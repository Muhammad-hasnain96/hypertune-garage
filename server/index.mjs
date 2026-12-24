import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { client, ensureDbReady, execute, logAudit, queryAll, queryOne } from './db.mjs';
import { hashPassword, requireAuth, requireRole, signToken, verifyPassword } from './auth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Ensure database tables & seed data are ready before handling any API request
app.use('/api', async (_req, res, next) => {
  try {
    await ensureDbReady();
    return next();
  } catch (err) {
    console.error('Database initialization error:', err);
    return res.status(500).json({ error: 'Database initialization failed.' });
  }
});

function generateRefId() {
  return `HT-${Math.floor(100000 + Math.random() * 900000)}`;
}

function sanitizePartForRole(part, role) {
  if (role === 'owner') return part;
  const { purchase_price: _hidden, ...rest } = part;
  return rest;
}

// ==========================================
// 1. PUBLIC HEALTH & WEBSITE ENDPOINTS
// ==========================================
app.get('/api/health', async (_req, res) => {
  const [aRes, iRes, tRes, pRes, cRes] = await client.batch(
    [
      'SELECT COUNT(*) AS cnt FROM appointments',
      'SELECT COUNT(*) AS cnt FROM inquiries',
      'SELECT COUNT(*) AS cnt FROM testimonials',
      'SELECT COUNT(*) AS cnt FROM parts',
      'SELECT COUNT(*) AS cnt FROM customers',
    ],
    'read'
  );

  res.json({
    ok: true,
    database: process.env.TURSO_DATABASE_URL ? 'turso-libsql' : 'sqlite',
    counts: {
      appointments: Number(aRes.rows[0]?.cnt ?? 0),
      inquiries: Number(iRes.rows[0]?.cnt ?? 0),
      testimonials: Number(tRes.rows[0]?.cnt ?? 0),
      parts: Number(pRes.rows[0]?.cnt ?? 0),
      customers: Number(cRes.rows[0]?.cnt ?? 0),
    },
  });
});

app.post('/api/appointments', async (req, res) => {
  const {
    brand,
    modelVariant = '',
    modelYear,
    powertrain,
    serviceSlug,
    serviceTitle,
    branch,
    preferredDate,
    timeSlot,
    customerName,
    customerPhone,
    notes = '',
  } = req.body || {};

  if (!brand || !serviceSlug || !serviceTitle || !preferredDate || !timeSlot || !customerName || !customerPhone) {
    return res.status(400).json({ error: 'Missing required appointment fields.' });
  }

  let referenceId = generateRefId();
  while (await queryOne('SELECT id FROM appointments WHERE reference_id = ?', [referenceId])) {
    referenceId = generateRefId();
  }

  const result = await execute(
    `INSERT INTO appointments (
      reference_id, brand, model_variant, model_year, powertrain,
      service_slug, service_title, branch, preferred_date, time_slot,
      customer_name, customer_phone, notes, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [
      referenceId,
      String(brand),
      String(modelVariant),
      String(modelYear || '2024'),
      String(powertrain || 'Petrol'),
      String(serviceSlug),
      String(serviceTitle),
      String(branch || 'HyperTune Garage - Islamabad Flagship Hub'),
      String(preferredDate),
      String(timeSlot),
      String(customerName).trim(),
      String(customerPhone).trim(),
      String(notes).trim(),
    ]
  );

  const created = await queryOne('SELECT * FROM appointments WHERE id = ?', [result.lastInsertRowid]);
  return res.status(201).json(created);
});

app.post('/api/inquiries', async (req, res) => {
  const { name, phone, message } = req.body || {};
  if (!name || !phone || !message) {
    return res.status(400).json({ error: 'Name, phone, and message are required.' });
  }
  const result = await execute(
    'INSERT INTO inquiries (name, phone, message, status) VALUES (?, ?, ?, ?)',
    [String(name).trim(), String(phone).trim(), String(message).trim(), 'new']
  );
  const created = await queryOne('SELECT * FROM inquiries WHERE id = ?', [result.lastInsertRowid]);
  return res.status(201).json(created);
});

app.get('/api/testimonials', async (_req, res) => {
  const rows = await queryAll('SELECT * FROM testimonials ORDER BY id DESC');
  res.json(rows);
});

app.post('/api/testimonials', async (req, res) => {
  const { name, vehicle, service, rating = 5, quote } = req.body || {};
  if (!name || !vehicle || !service || !quote) {
    return res.status(400).json({ error: 'All review fields are required.' });
  }
  const clampedRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const result = await execute(
    'INSERT INTO testimonials (name, vehicle, service, rating, quote, date_label) VALUES (?, ?, ?, ?, ?, ?)',
    [
      String(name).trim(),
      String(vehicle).trim(),
      String(service).trim(),
      clampedRating,
      String(quote).trim(),
      'Just now',
    ]
  );
  const created = await queryOne('SELECT * FROM testimonials WHERE id = ?', [result.lastInsertRowid]);
  return res.status(201).json(created);
});

// ==========================================
// 2. AUTHENTICATION & USER MANAGEMENT
// ==========================================
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }
  const user = await queryOne('SELECT * FROM users WHERE username = ?', [String(username).trim().toLowerCase()]);
  if (!user || !user.active || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }
  const token = signToken(user);
  await logAudit({
    user: { id: user.id, username: user.username, role: user.role },
    action: 'LOGIN',
    entity: 'users',
    entityId: user.id,
    details: `${user.role} logged in`,
  });
  return res.json({
    token,
    user: {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      role: user.role,
    },
  });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.get('/api/users', requireAuth, requireRole('owner'), async (_req, res) => {
  const rows = await queryAll(
    'SELECT id, username, full_name, role, active, created_at FROM users ORDER BY id ASC'
  );
  res.json(rows);
});

app.post('/api/users', requireAuth, requireRole('owner'), async (req, res) => {
  const { username, fullName, role, password } = req.body || {};
  if (!username || !fullName || !role || !password) {
    return res.status(400).json({ error: 'Username, fullName, role, and password are required.' });
  }
  if (!['owner', 'cashier', 'mechanic'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role.' });
  }
  const cleanUser = String(username).trim().toLowerCase();
  const existing = await queryOne('SELECT id FROM users WHERE username = ?', [cleanUser]);
  if (existing) {
    return res.status(409).json({ error: 'Username already exists.' });
  }
  const result = await execute(
    'INSERT INTO users (username, full_name, role, password_hash, active) VALUES (?, ?, ?, ?, 1)',
    [cleanUser, String(fullName).trim(), role, hashPassword(password)]
  );
  const created = await queryOne(
    'SELECT id, username, full_name, role, active, created_at FROM users WHERE id = ?',
    [result.lastInsertRowid]
  );
  await logAudit({
    user: req.user,
    action: 'CREATE',
    entity: 'users',
    entityId: created.id,
    details: `Created user ${cleanUser} (${role})`,
  });
  return res.status(201).json(created);
});

app.patch('/api/users/:id', requireAuth, requireRole('owner'), async (req, res) => {
  const id = Number(req.params.id);
  const { active, password } = req.body || {};
  const existing = await queryOne('SELECT * FROM users WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'User not found.' });

  if (typeof active === 'number' || typeof active === 'boolean') {
    await execute('UPDATE users SET active = ? WHERE id = ?', [active ? 1 : 0, id]);
  }
  if (password && String(password).length >= 4) {
    await execute('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(password), id]);
  }
  const updated = await queryOne(
    'SELECT id, username, full_name, role, active, created_at FROM users WHERE id = ?',
    [id]
  );
  await logAudit({
    user: req.user,
    action: 'UPDATE',
    entity: 'users',
    entityId: id,
    details: `Updated user ${existing.username}`,
  });
  return res.json(updated);
});

app.get('/api/audit-logs', requireAuth, requireRole('owner'), async (_req, res) => {
  const rows = await queryAll('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 150');
  res.json(rows);
});

// ==========================================
// 3. ERP SUMMARY & PROTECTED BOOKINGS
// ==========================================
app.get('/api/erp/summary', requireAuth, async (_req, res) => {
  const [totalParts, lowStock, totalCustomers, totalReceivables, pendingAppts, newInquiries, activeJobs, todaySales] =
    await client.batch(
      [
        'SELECT COUNT(*) AS cnt FROM parts',
        'SELECT COUNT(*) AS cnt FROM parts WHERE stock_qty <= min_stock_alert',
        'SELECT COUNT(*) AS cnt FROM customers',
        'SELECT COALESCE(SUM(balance), 0) AS total FROM customers WHERE balance > 0',
        "SELECT COUNT(*) AS cnt FROM appointments WHERE status = 'pending'",
        "SELECT COUNT(*) AS cnt FROM inquiries WHERE status = 'new'",
        "SELECT COUNT(*) AS cnt FROM job_cards WHERE status IN ('waiting', 'in_progress')",
        "SELECT COALESCE(SUM(grand_total), 0) AS total FROM invoices WHERE date(created_at) = date('now')",
      ],
      'read'
    );

  res.json({
    totalParts: Number(totalParts.rows[0]?.cnt ?? 0),
    lowStockCount: Number(lowStock.rows[0]?.cnt ?? 0),
    totalCustomers: Number(totalCustomers.rows[0]?.cnt ?? 0),
    totalReceivables: Number(totalReceivables.rows[0]?.total ?? 0),
    pendingAppointments: Number(pendingAppts.rows[0]?.cnt ?? 0),
    newInquiries: Number(newInquiries.rows[0]?.cnt ?? 0),
    activeJobCards: Number(activeJobs.rows[0]?.cnt ?? 0),
    todaySales: Number(todaySales.rows[0]?.total ?? 0),
  });
});

app.get('/api/staff/mechanics', requireAuth, async (_req, res) => {
  const rows = await queryAll(
    "SELECT id, username, full_name, role FROM users WHERE active = 1 ORDER BY role = 'mechanic' DESC, id ASC"
  );
  res.json(rows);
});

app.get('/api/appointments', requireAuth, async (req, res) => {
  const { status } = req.query;
  const rows =
    status && status !== 'all'
      ? await queryAll('SELECT * FROM appointments WHERE status = ? ORDER BY id DESC', [String(status)])
      : await queryAll('SELECT * FROM appointments ORDER BY id DESC');
  res.json(rows);
});

app.patch('/api/appointments/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  const allowed = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }
  const info = await execute('UPDATE appointments SET status = ? WHERE id = ?', [status, id]);
  if (info.rowsAffected === 0) return res.status(404).json({ error: 'Appointment not found.' });
  const updated = await queryOne('SELECT * FROM appointments WHERE id = ?', [id]);
  await logAudit({
    user: req.user,
    action: 'UPDATE',
    entity: 'appointments',
    entityId: id,
    details: `Status changed to ${status} (${updated.reference_id})`,
  });
  return res.json(updated);
});

app.delete('/api/appointments/:id', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const id = Number(req.params.id);
  const existing = await queryOne('SELECT reference_id FROM appointments WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Appointment not found.' });
  await execute('DELETE FROM appointments WHERE id = ?', [id]);
  await logAudit({
    user: req.user,
    action: 'DELETE',
    entity: 'appointments',
    entityId: id,
    details: `Deleted appointment ${existing.reference_id}`,
  });
  return res.json({ deleted: true, id });
});

app.post('/api/appointments/:id/convert-to-job', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const appt = await queryOne('SELECT * FROM appointments WHERE id = ?', [id]);
  if (!appt) return res.status(404).json({ error: 'Appointment not found.' });

  // Find or create customer by phone
  let customer = await queryOne('SELECT * FROM customers WHERE phone = ?', [appt.customer_phone]);
  if (!customer) {
    const cRes = await execute(
      'INSERT INTO customers (type, name, phone, address, balance) VALUES (?, ?, ?, ?, 0)',
      ['retail', appt.customer_name, appt.customer_phone, 'Islamabad']
    );
    customer = await queryOne('SELECT * FROM customers WHERE id = ?', [cRes.lastInsertRowid]);
  }

  // Find or create vehicle
  let vehicle = await queryOne(
    'SELECT * FROM vehicles WHERE customer_id = ? AND brand = ? ORDER BY id DESC LIMIT 1',
    [customer.id, appt.brand]
  );
  if (!vehicle) {
    const vRes = await execute(
      'INSERT INTO vehicles (customer_id, plate_number, brand, model, year) VALUES (?, ?, ?, ?, ?)',
      [customer.id, `NEW-${appt.id}`, appt.brand, appt.model_variant || 'Standard', appt.model_year || '']
    );
    vehicle = await queryOne('SELECT * FROM vehicles WHERE id = ?', [vRes.lastInsertRowid]);
  }

  let jobNumber = `JC-${Math.floor(100000 + Math.random() * 900000)}`;
  while (await queryOne('SELECT id FROM job_cards WHERE job_number = ?', [jobNumber])) {
    jobNumber = `JC-${Math.floor(100000 + Math.random() * 900000)}`;
  }

  const complaint = `Online Booking ${appt.reference_id}: ${appt.service_title}${appt.notes ? ` (${appt.notes})` : ''}`;
  const jcRes = await execute(
    `INSERT INTO job_cards (
      job_number, customer_id, vehicle_id, complaint, vehicle_condition,
      work_types, status, labor_charges, parts_total, grand_total, created_by
    ) VALUES (?, ?, ?, ?, ?, 'Mechanical', 'in_progress', 0, 0, 0, ?)`,
    [jobNumber, customer.id, vehicle.id, complaint, `${appt.model_year} ${appt.brand} ${appt.model_variant} (${appt.powertrain})`, req.user.username]
  );

  await execute("UPDATE appointments SET status = 'in_progress' WHERE id = ?", [id]);
  const createdJc = await queryOne('SELECT * FROM job_cards WHERE id = ?', [jcRes.lastInsertRowid]);

  await logAudit({
    user: req.user,
    action: 'CONVERT_TO_JOB',
    entity: 'appointments',
    entityId: id,
    details: `Converted booking ${appt.reference_id} -> ${createdJc.job_number}`,
  });

  return res.status(201).json(createdJc);
});

app.get('/api/inquiries', requireAuth, async (_req, res) => {
  const rows = await queryAll('SELECT * FROM inquiries ORDER BY id DESC');
  res.json(rows);
});

app.patch('/api/inquiries/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  const allowed = ['new', 'contacted', 'resolved'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid inquiry status.' });
  }
  const info = await execute('UPDATE inquiries SET status = ? WHERE id = ?', [status, id]);
  if (info.rowsAffected === 0) return res.status(404).json({ error: 'Inquiry not found.' });
  const updated = await queryOne('SELECT * FROM inquiries WHERE id = ?', [id]);
  await logAudit({
    user: req.user,
    action: 'UPDATE',
    entity: 'inquiries',
    entityId: id,
    details: `Inquiry status -> ${status}`,
  });
  return res.json(updated);
});

// ==========================================
// 4. INVENTORY / PARTS & STOCK MOVEMENTS
// ==========================================
app.get('/api/parts', requireAuth, async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const lowStockOnly = req.query.lowStock === 'true';

  let rows = await queryAll('SELECT * FROM parts ORDER BY id DESC');
  if (q) {
    const qNorm = q.replace(/\s+/g, '');
    rows = rows.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.code.toLowerCase().replace(/\s+/g, '').includes(qNorm) ||
        (p.alt_codes || '').toLowerCase().includes(q) ||
        (p.alt_codes || '').toLowerCase().replace(/\s+/g, '').includes(qNorm) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.compatible_vehicle || '').toLowerCase().includes(q) ||
        (p.rack_location || '').toLowerCase().includes(q)
    );
  }
  if (lowStockOnly) {
    rows = rows.filter((p) => Number(p.stock_qty) <= Number(p.min_stock_alert));
  }
  res.json(rows.map((p) => sanitizePartForRole(p, req.user.role)));
});

app.post('/api/parts', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const {
    code,
    name,
    brand = '',
    compatibleVehicle = '',
    rackLocation = '',
    altCodes = '',
    weightValue = 0,
    weightUnit = 'kg',
    purchasePrice = 0,
    retailPrice = 0,
    wholesalePrice = 0,
    stockQty = 0,
    minStockAlert = 5,
  } = req.body || {};

  if (!code || !name) {
    return res.status(400).json({ error: 'Part code and name are required.' });
  }
  const cleanCode = String(code).trim().toUpperCase();
  const dup = await queryOne('SELECT id FROM parts WHERE code = ?', [cleanCode]);
  if (dup) {
    return res.status(409).json({ error: `Part code ${cleanCode} already exists.` });
  }

  const normalizedAltCodes = String(altCodes)
    .split(/[\n,;]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
    .join(', ');

  const safeUnit = weightUnit === 'g' ? 'g' : weightUnit === 'L' ? 'L' : 'kg';
  const safePurchase = req.user.role === 'owner' ? Number(purchasePrice) || 0 : 0;
  const result = await execute(
    `INSERT INTO parts (
      code, name, brand, compatible_vehicle, rack_location, alt_codes,
      weight_value, weight_unit,
      purchase_price, retail_price, wholesale_price, stock_qty, min_stock_alert
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      cleanCode,
      String(name).trim(),
      String(brand).trim(),
      String(compatibleVehicle).trim(),
      String(rackLocation).trim(),
      normalizedAltCodes,
      Math.max(0, Number(weightValue) || 0),
      safeUnit,
      safePurchase,
      Number(retailPrice) || 0,
      Number(wholesalePrice) || 0,
      Number(stockQty) || 0,
      Number(minStockAlert) || 5,
    ]
  );

  const created = await queryOne('SELECT * FROM parts WHERE id = ?', [result.lastInsertRowid]);
  await logAudit({
    user: req.user,
    action: 'CREATE',
    entity: 'parts',
    entityId: created.id,
    details: `Added part ${created.code} (${created.name}), qty=${created.stock_qty}`,
  });
  return res.status(201).json(sanitizePartForRole(created, req.user.role));
});

app.patch('/api/parts/:id', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const id = Number(req.params.id);
  const existing = await queryOne('SELECT * FROM parts WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Part not found.' });

  const {
    code = existing.code,
    name = existing.name,
    brand = existing.brand,
    compatibleVehicle = existing.compatible_vehicle,
    rackLocation = existing.rack_location,
    altCodes,
    weightValue = existing.weight_value,
    weightUnit = existing.weight_unit,
    purchasePrice,
    retailPrice = existing.retail_price,
    wholesalePrice = existing.wholesale_price,
    minStockAlert = existing.min_stock_alert,
  } = req.body || {};

  const nextCode = String(code).trim().toUpperCase() || existing.code;
  if (nextCode !== existing.code) {
    const dup = await queryOne('SELECT id FROM parts WHERE code = ? AND id != ?', [nextCode, id]);
    if (dup) {
      return res.status(409).json({ error: `Part code ${nextCode} already exists.` });
    }
  }

  // Auto-preserve old SKU in alt_codes when SKU changes
  let nextAltCodes =
    altCodes !== undefined
      ? String(altCodes)
          .split(/[\n,;]+/)
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
          .join(', ')
      : String(existing.alt_codes || '');
  if (nextCode !== existing.code) {
    const list = nextAltCodes.split(',').map((s) => s.trim()).filter(Boolean);
    if (!list.includes(existing.code)) list.push(existing.code);
    nextAltCodes = list.join(', ');
  }

  const nextPurchase =
    req.user.role === 'owner' && purchasePrice !== undefined
      ? Number(purchasePrice)
      : Number(existing.purchase_price);

  await execute(
    `UPDATE parts SET
      code = ?, name = ?, brand = ?, compatible_vehicle = ?, rack_location = ?, alt_codes = ?,
      weight_value = ?, weight_unit = ?,
      purchase_price = ?, retail_price = ?, wholesale_price = ?, min_stock_alert = ?
     WHERE id = ?`,
    [
      nextCode,
      String(name).trim(),
      String(brand).trim(),
      String(compatibleVehicle).trim(),
      String(rackLocation).trim(),
      nextAltCodes,
      Math.max(0, Number(weightValue) || 0),
      weightUnit === 'g' ? 'g' : weightUnit === 'L' ? 'L' : 'kg',
      nextPurchase,
      Number(retailPrice),
      Number(wholesalePrice),
      Number(minStockAlert),
      id,
    ]
  );

  const updated = await queryOne('SELECT * FROM parts WHERE id = ?', [id]);
  await logAudit({
    user: req.user,
    action: 'UPDATE',
    entity: 'parts',
    entityId: id,
    details: `Updated part ${updated.code}${nextCode !== existing.code ? ` (was ${existing.code})` : ''}`,
  });
  return res.json(sanitizePartForRole(updated, req.user.role));
});

app.delete('/api/parts/:id', requireAuth, requireRole('owner'), async (req, res) => {
  const id = Number(req.params.id);
  const existing = await queryOne('SELECT code, name FROM parts WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Part not found.' });
  await execute('DELETE FROM parts WHERE id = ?', [id]);
  await logAudit({
    user: req.user,
    action: 'DELETE',
    entity: 'parts',
    entityId: id,
    details: `Deleted part ${existing.code} (${existing.name})`,
  });
  return res.json({ deleted: true, id });
});

app.post('/api/parts/:id/movement', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const id = Number(req.params.id);
  const { movementType, qty = 0, toLocation = '', notes = '' } = req.body || {};
  const part = await queryOne('SELECT * FROM parts WHERE id = ?', [id]);
  if (!part) return res.status(404).json({ error: 'Part not found.' });

  const allowed = ['restock', 'transfer', 'damage', 'return'];
  if (!allowed.includes(movementType)) {
    return res.status(400).json({ error: 'Invalid movement type.' });
  }

  const numQty = Math.abs(Number(qty) || 0);
  let qtyChange = 0;
  let nextLocation = part.rack_location;

  if (movementType === 'restock' || movementType === 'return') {
    qtyChange = numQty;
  } else if (movementType === 'damage') {
    if (numQty > Number(part.stock_qty)) {
      return res.status(400).json({ error: 'Damage quantity exceeds current stock.' });
    }
    qtyChange = -numQty;
  } else if (movementType === 'transfer') {
    if (!String(toLocation).trim()) {
      return res.status(400).json({ error: 'Destination rack location is required for transfer.' });
    }
    nextLocation = String(toLocation).trim();
  }

  await execute('UPDATE parts SET stock_qty = stock_qty + ?, rack_location = ? WHERE id = ?', [
    qtyChange,
    nextLocation,
    id,
  ]);

  await execute(
    `INSERT INTO stock_movements (part_id, movement_type, qty_change, from_location, to_location, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      movementType,
      qtyChange,
      part.rack_location || '',
      nextLocation || '',
      String(notes).trim(),
      req.user.username,
    ]
  );

  const updated = await queryOne('SELECT * FROM parts WHERE id = ?', [id]);
  await logAudit({
    user: req.user,
    action: 'STOCK_MOVEMENT',
    entity: 'parts',
    entityId: id,
    details: `${part.code}: ${movementType} (${qtyChange >= 0 ? `+${qtyChange}` : qtyChange}) -> loc: ${nextLocation}`,
  });
  return res.json(sanitizePartForRole(updated, req.user.role));
});

app.get('/api/parts/:id/movements', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const rows = await queryAll(
    'SELECT * FROM stock_movements WHERE part_id = ? ORDER BY id DESC LIMIT 50',
    [id]
  );
  res.json(rows);
});

app.post('/api/parts/import', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const { rows } = req.body || {};
  if (!Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'No rows provided for import.' });
  }

  let inserted = 0;
  let updated = 0;

  for (const row of rows) {
    const code = String(row.code || row.Code || row.SKU || '').trim().toUpperCase();
    const name = String(row.name || row.Name || row.Part || '').trim();
    if (!code || !name) continue;

    const brand = String(row.brand || row.Brand || '').trim();
    const compatibleVehicle = String(row.compatible_vehicle || row.Vehicle || row.Car || '').trim();
    const rackLocation = String(row.rack_location || row.Location || row.Rack || '').trim();
    const weightVal = Math.max(0, Number(row.weight_value || row.weight || row.Weight || 0) || 0);
    const rawUnit = String(row.weight_unit || row.unit || row.Unit || 'kg').trim().toLowerCase();
    const weightUnit =
      rawUnit === 'g' || rawUnit === 'gram' || rawUnit === 'grams'
        ? 'g'
        : rawUnit === 'l' || rawUnit === 'ltr' || rawUnit === 'litre' || rawUnit === 'litres' || rawUnit === 'liter' || rawUnit === 'liters'
        ? 'L'
        : 'kg';
    const purchasePrice =
      req.user.role === 'owner' ? Number(row.purchase_price || row.Purchase || 0) || 0 : 0;
    const retailPrice = Number(row.retail_price || row.Retail || row.Price || 0) || 0;
    const wholesalePrice = Number(row.wholesale_price || row.Wholesale || retailPrice) || 0;
    const stockQty = Number(row.stock_qty || row.Qty || row.Quantity || 0) || 0;
    const minStockAlert = Number(row.min_stock_alert || row.MinAlert || 5) || 5;

    const existing = await queryOne('SELECT id, purchase_price FROM parts WHERE code = ?', [code]);
    if (existing) {
      await execute(
        `UPDATE parts SET name = ?, brand = ?, compatible_vehicle = ?, rack_location = ?,
         weight_value = ?, weight_unit = ?,
         purchase_price = ?, retail_price = ?, wholesale_price = ?, stock_qty = ?, min_stock_alert = ?
         WHERE id = ?`,
        [
          name,
          brand,
          compatibleVehicle,
          rackLocation,
          weightVal,
          weightUnit,
          req.user.role === 'owner' ? purchasePrice : Number(existing.purchase_price),
          retailPrice,
          wholesalePrice,
          stockQty,
          minStockAlert,
          existing.id,
        ]
      );
      updated++;
    } else {
      await execute(
        `INSERT INTO parts (code, name, brand, compatible_vehicle, rack_location, weight_value, weight_unit, purchase_price, retail_price, wholesale_price, stock_qty, min_stock_alert)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [code, name, brand, compatibleVehicle, rackLocation, weightVal, weightUnit, purchasePrice, retailPrice, wholesalePrice, stockQty, minStockAlert]
      );
      inserted++;
    }
  }

  await logAudit({
    user: req.user,
    action: 'IMPORT',
    entity: 'parts',
    details: `Imported Excel/CSV parts: ${inserted} inserted, ${updated} updated`,
  });

  return res.json({ ok: true, inserted, updated });
});

// ==========================================
// 5. CUSTOMERS, SHOPKEEPERS, VEHICLES & UDHAAR
// ==========================================
app.get('/api/customers', requireAuth, async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const type = String(req.query.type || 'all');

  let rows = await queryAll(
    `SELECT c.*,
      (SELECT COUNT(*) FROM vehicles v WHERE v.customer_id = c.id) AS vehicle_count
     FROM customers c
     ORDER BY c.id DESC`
  );

  if (type !== 'all') {
    rows = rows.filter((c) => c.type === type);
  }
  if (q) {
    rows = rows.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
    );
  }
  res.json(rows);
});

app.post('/api/customers', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const { type = 'retail', name, phone, address = '', notes = '', openingBalance = 0 } = req.body || {};
  if (!name || !phone) {
    return res.status(400).json({ error: 'Customer name and phone are required.' });
  }
  if (!['retail', 'shopkeeper', 'walk_in'].includes(type)) {
    return res.status(400).json({ error: 'Invalid customer type.' });
  }

  const openBal = Number(openingBalance) || 0;
  const result = await execute(
    'INSERT INTO customers (type, name, phone, address, notes, balance) VALUES (?, ?, ?, ?, ?, ?)',
    [type, String(name).trim(), String(phone).trim(), String(address).trim(), String(notes).trim(), openBal]
  );

  if (openBal !== 0) {
    await execute(
      `INSERT INTO ledger_entries (customer_id, entry_type, amount, payment_method, description, created_by)
       VALUES (?, ?, ?, 'udhaar', 'Opening balance', ?)`,
      [result.lastInsertRowid, openBal > 0 ? 'debit' : 'credit', Math.abs(openBal), req.user.username]
    );
  }

  const created = await queryOne('SELECT * FROM customers WHERE id = ?', [result.lastInsertRowid]);
  await logAudit({
    user: req.user,
    action: 'CREATE',
    entity: 'customers',
    entityId: created.id,
    details: `Added ${type}: ${created.name} (${created.phone})`,
  });
  return res.status(201).json(created);
});

app.get('/api/customers/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const customer = await queryOne('SELECT * FROM customers WHERE id = ?', [id]);
  if (!customer) return res.status(404).json({ error: 'Customer not found.' });

  const [vehicles, ledger] = await Promise.all([
    queryAll('SELECT * FROM vehicles WHERE customer_id = ? ORDER BY id DESC', [id]),
    queryAll('SELECT * FROM ledger_entries WHERE customer_id = ? ORDER BY id DESC', [id]),
  ]);
  return res.json({ customer, vehicles, ledger });
});

app.post('/api/customers/:id/vehicles', requireAuth, async (req, res) => {
  const customerId = Number(req.params.id);
  const customer = await queryOne('SELECT id, name FROM customers WHERE id = ?', [customerId]);
  if (!customer) return res.status(404).json({ error: 'Customer not found.' });

  const { plateNumber, brand, model, year = '', chassisNo = '', color = '', mileage = 0 } = req.body || {};
  if (!plateNumber || !brand || !model) {
    return res.status(400).json({ error: 'Plate number, brand, and model are required.' });
  }

  const result = await execute(
    `INSERT INTO vehicles (customer_id, plate_number, brand, model, year, chassis_no, color, mileage)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      customerId,
      String(plateNumber).trim().toUpperCase(),
      String(brand).trim(),
      String(model).trim(),
      String(year).trim(),
      String(chassisNo).trim().toUpperCase(),
      String(color).trim(),
      Number(mileage) || 0,
    ]
  );

  const created = await queryOne('SELECT * FROM vehicles WHERE id = ?', [result.lastInsertRowid]);
  await logAudit({
    user: req.user,
    action: 'CREATE',
    entity: 'vehicles',
    entityId: created.id,
    details: `Added vehicle ${created.plate_number} (${created.brand} ${created.model}) for ${customer.name}`,
  });
  return res.status(201).json(created);
});

app.post('/api/customers/:id/ledger', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const customerId = Number(req.params.id);
  const customer = await queryOne('SELECT * FROM customers WHERE id = ?', [customerId]);
  if (!customer) return res.status(404).json({ error: 'Customer not found.' });

  const { entryType, amount, paymentMethod = 'cash', description } = req.body || {};
  if (!['debit', 'credit'].includes(entryType)) {
    return res.status(400).json({ error: 'entryType must be debit or credit.' });
  }
  const numAmount = Number(amount);
  if (!numAmount || numAmount <= 0 || !description) {
    return res.status(400).json({ error: 'Positive amount and description are required.' });
  }

  const delta = entryType === 'debit' ? numAmount : -numAmount;
  await execute('UPDATE customers SET balance = balance + ? WHERE id = ?', [delta, customerId]);
  const ledgerRes = await execute(
    `INSERT INTO ledger_entries (customer_id, entry_type, amount, payment_method, description, created_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [customerId, entryType, numAmount, String(paymentMethod), String(description).trim(), req.user.username]
  );

  const updatedCustomer = await queryOne('SELECT * FROM customers WHERE id = ?', [customerId]);
  const entry = await queryOne('SELECT * FROM ledger_entries WHERE id = ?', [ledgerRes.lastInsertRowid]);

  await logAudit({
    user: req.user,
    action: 'LEDGER',
    entity: 'customers',
    entityId: customerId,
    details: `${customer.name}: ${entryType} PKR ${numAmount} (${paymentMethod}) - ${description}`,
  });

  return res.status(201).json({ customer: updatedCustomer, entry });
});

// ==========================================
// 6. JOB CARDS / WORK ORDERS
// ==========================================
async function recalcJobCardTotals(jobCardId) {
  const partsSum = await queryOne(
    'SELECT COALESCE(SUM(line_total), 0) AS total FROM job_card_parts WHERE job_card_id = ?',
    [jobCardId]
  );
  const jc = await queryOne('SELECT labor_charges FROM job_cards WHERE id = ?', [jobCardId]);
  const partsTotal = Number(partsSum?.total ?? 0);
  const labor = Number(jc?.labor_charges ?? 0);
  await execute(
    "UPDATE job_cards SET parts_total = ?, grand_total = ?, updated_at = datetime('now') WHERE id = ?",
    [partsTotal, partsTotal + labor, jobCardId]
  );
}

app.get('/api/job-cards', requireAuth, async (req, res) => {
  const status = String(req.query.status || 'all');
  const q = String(req.query.q || '').trim().toLowerCase();

  let rows = await queryAll(`
    SELECT jc.*,
      c.name AS customer_name, c.phone AS customer_phone, c.type AS customer_type,
      v.plate_number, v.brand AS vehicle_brand, v.model AS vehicle_model, v.year AS vehicle_year,
      (SELECT COUNT(*) FROM job_card_parts jcp WHERE jcp.job_card_id = jc.id) AS parts_count
    FROM job_cards jc
    JOIN customers c ON c.id = jc.customer_id
    LEFT JOIN vehicles v ON v.id = jc.vehicle_id
    ORDER BY jc.id DESC
  `);

  if (status !== 'all') {
    rows = rows.filter((r) => r.status === status);
  }
  if (q) {
    rows = rows.filter(
      (r) =>
        r.job_number.toLowerCase().includes(q) ||
        r.customer_name.toLowerCase().includes(q) ||
        (r.plate_number || '').toLowerCase().includes(q) ||
        r.complaint.toLowerCase().includes(q)
    );
  }
  res.json(rows);
});

app.post('/api/job-cards', requireAuth, async (req, res) => {
  const {
    customerId,
    vehicleId = null,
    complaint,
    vehicleCondition = '',
    workTypes = 'Mechanical',
    assignedMechanicId = null,
    laborCharges = 0,
  } = req.body || {};

  if (!customerId || !complaint) {
    return res.status(400).json({ error: 'Customer and complaint are required.' });
  }

  const customer = await queryOne('SELECT id, name FROM customers WHERE id = ?', [Number(customerId)]);
  if (!customer) return res.status(404).json({ error: 'Customer not found.' });

  let mechanicName = '';
  if (assignedMechanicId) {
    const mech = await queryOne('SELECT full_name FROM users WHERE id = ?', [Number(assignedMechanicId)]);
    mechanicName = mech?.full_name || '';
  }

  let jobNumber = `JC-${Math.floor(100000 + Math.random() * 900000)}`;
  while (await queryOne('SELECT id FROM job_cards WHERE job_number = ?', [jobNumber])) {
    jobNumber = `JC-${Math.floor(100000 + Math.random() * 900000)}`;
  }

  const labor = Math.max(0, Number(laborCharges) || 0);
  const result = await execute(
    `INSERT INTO job_cards (
      job_number, customer_id, vehicle_id, complaint, vehicle_condition,
      work_types, assigned_mechanic_id, assigned_mechanic_name, status,
      labor_charges, parts_total, grand_total, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'waiting', ?, 0, ?, ?)`,
    [
      jobNumber,
      Number(customerId),
      vehicleId ? Number(vehicleId) : null,
      String(complaint).trim(),
      String(vehicleCondition).trim(),
      String(workTypes).trim() || 'Mechanical',
      assignedMechanicId ? Number(assignedMechanicId) : null,
      mechanicName,
      labor,
      labor,
      req.user.username,
    ]
  );

  const created = await queryOne('SELECT * FROM job_cards WHERE id = ?', [result.lastInsertRowid]);
  await logAudit({
    user: req.user,
    action: 'CREATE',
    entity: 'job_cards',
    entityId: created.id,
    details: `Created ${created.job_number} for ${customer.name}`,
  });
  return res.status(201).json(created);
});

app.get('/api/job-cards/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const jobCard = await queryOne(
    `SELECT jc.*,
      c.name AS customer_name, c.phone AS customer_phone, c.type AS customer_type, c.address AS customer_address,
      v.plate_number, v.brand AS vehicle_brand, v.model AS vehicle_model, v.year AS vehicle_year, v.color AS vehicle_color, v.mileage AS vehicle_mileage
     FROM job_cards jc
     JOIN customers c ON c.id = jc.customer_id
     LEFT JOIN vehicles v ON v.id = jc.vehicle_id
     WHERE jc.id = ?`,
    [id]
  );
  if (!jobCard) return res.status(404).json({ error: 'Job card not found.' });

  const parts = await queryAll('SELECT * FROM job_card_parts WHERE job_card_id = ? ORDER BY id ASC', [id]);
  return res.json({ jobCard, parts });
});

app.patch('/api/job-cards/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await queryOne('SELECT * FROM job_cards WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Job card not found.' });

  const {
    status = existing.status,
    assignedMechanicId,
    laborCharges,
    complaint = existing.complaint,
    vehicleCondition = existing.vehicle_condition,
    workTypes = existing.work_types,
  } = req.body || {};

  const allowed = ['waiting', 'in_progress', 'completed', 'delivered'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid job card status.' });
  }

  let mechId = existing.assigned_mechanic_id;
  let mechName = existing.assigned_mechanic_name;
  if (assignedMechanicId !== undefined) {
    mechId = assignedMechanicId ? Number(assignedMechanicId) : null;
    if (mechId) {
      const m = await queryOne('SELECT full_name FROM users WHERE id = ?', [mechId]);
      mechName = m?.full_name || '';
    } else {
      mechName = '';
    }
  }

  const nextLabor = laborCharges !== undefined ? Math.max(0, Number(laborCharges) || 0) : Number(existing.labor_charges);

  await execute(
    `UPDATE job_cards SET
      status = ?, assigned_mechanic_id = ?, assigned_mechanic_name = ?,
      labor_charges = ?, complaint = ?, vehicle_condition = ?, work_types = ?,
      updated_at = datetime('now')
     WHERE id = ?`,
    [status, mechId, mechName, nextLabor, String(complaint).trim(), String(vehicleCondition).trim(), String(workTypes).trim(), id]
  );

  await recalcJobCardTotals(id);
  const updated = await queryOne('SELECT * FROM job_cards WHERE id = ?', [id]);
  await logAudit({
    user: req.user,
    action: 'UPDATE',
    entity: 'job_cards',
    entityId: id,
    details: `${existing.job_number}: status=${status}, labor=${nextLabor}`,
  });
  return res.json(updated);
});

app.post('/api/job-cards/:id/parts', requireAuth, async (req, res) => {
  const jobCardId = Number(req.params.id);
  const { partId, qty = 1 } = req.body || {};
  const numQty = Math.max(1, Math.floor(Number(qty) || 1));

  const jc = await queryOne(
    `SELECT jc.*, c.type AS customer_type FROM job_cards jc JOIN customers c ON c.id = jc.customer_id WHERE jc.id = ?`,
    [jobCardId]
  );
  if (!jc) return res.status(404).json({ error: 'Job card not found.' });
  if (jc.invoice_id) return res.status(400).json({ error: 'Job card is already billed.' });

  const part = await queryOne('SELECT * FROM parts WHERE id = ?', [Number(partId)]);
  if (!part) return res.status(404).json({ error: 'Part not found.' });
  if (Number(part.stock_qty) < numQty) {
    return res.status(400).json({ error: `Insufficient stock for ${part.name} (Available: ${part.stock_qty}).` });
  }

  const unitPrice =
    jc.customer_type === 'shopkeeper' ? Number(part.wholesale_price) : Number(part.retail_price);
  const lineTotal = unitPrice * numQty;

  // Deduct stock automatically
  await execute('UPDATE parts SET stock_qty = stock_qty - ? WHERE id = ?', [numQty, part.id]);
  await execute(
    `INSERT INTO stock_movements (part_id, movement_type, qty_change, from_location, to_location, notes, created_by)
     VALUES (?, 'job_card', ?, ?, '', ?, ?)`,
    [part.id, -numQty, part.rack_location || '', `Used in ${jc.job_number}`, req.user.username]
  );

  await execute(
    `INSERT INTO job_card_parts (job_card_id, part_id, part_code, part_name, qty, unit_price, line_total)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [jobCardId, part.id, part.code, part.name, numQty, unitPrice, lineTotal]
  );

  await recalcJobCardTotals(jobCardId);
  await logAudit({
    user: req.user,
    action: 'JOB_PART_ADD',
    entity: 'job_cards',
    entityId: jobCardId,
    details: `${jc.job_number}: added ${numQty}x ${part.code} (auto-deducted stock)`,
  });

  const parts = await queryAll('SELECT * FROM job_card_parts WHERE job_card_id = ? ORDER BY id ASC', [jobCardId]);
  const updatedJc = await queryOne('SELECT * FROM job_cards WHERE id = ?', [jobCardId]);
  return res.status(201).json({ jobCard: updatedJc, parts });
});

app.delete('/api/job-cards/:id/parts/:itemId', requireAuth, async (req, res) => {
  const jobCardId = Number(req.params.id);
  const itemId = Number(req.params.itemId);

  const jc = await queryOne('SELECT * FROM job_cards WHERE id = ?', [jobCardId]);
  if (!jc) return res.status(404).json({ error: 'Job card not found.' });
  if (jc.invoice_id) return res.status(400).json({ error: 'Cannot modify parts on a billed job card.' });

  const item = await queryOne('SELECT * FROM job_card_parts WHERE id = ? AND job_card_id = ?', [itemId, jobCardId]);
  if (!item) return res.status(404).json({ error: 'Job card part item not found.' });

  // Restore stock
  await execute('UPDATE parts SET stock_qty = stock_qty + ? WHERE id = ?', [Number(item.qty), Number(item.part_id)]);
  await execute(
    `INSERT INTO stock_movements (part_id, movement_type, qty_change, notes, created_by)
     VALUES (?, 'return', ?, ?, ?)`,
    [Number(item.part_id), Number(item.qty), `Removed from ${jc.job_number}`, req.user.username]
  );

  await execute('DELETE FROM job_card_parts WHERE id = ?', [itemId]);
  await recalcJobCardTotals(jobCardId);
  await logAudit({
    user: req.user,
    action: 'JOB_PART_REMOVE',
    entity: 'job_cards',
    entityId: jobCardId,
    details: `${jc.job_number}: removed ${item.qty}x ${item.part_code} (stock restored)`,
  });

  const parts = await queryAll('SELECT * FROM job_card_parts WHERE job_card_id = ? ORDER BY id ASC', [jobCardId]);
  const updatedJc = await queryOne('SELECT * FROM job_cards WHERE id = ?', [jobCardId]);
  return res.json({ jobCard: updatedJc, parts });
});

// ==========================================
// 7. POS BILLING, INVOICES & SALES RETURNS
// ==========================================
app.get('/api/invoices', requireAuth, async (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  let rows = await queryAll('SELECT * FROM invoices ORDER BY id DESC LIMIT 100');
  if (q) {
    rows = rows.filter(
      (inv) =>
        inv.invoice_number.toLowerCase().includes(q) ||
        inv.customer_name.toLowerCase().includes(q) ||
        (inv.customer_phone || '').toLowerCase().includes(q)
    );
  }
  res.json(rows);
});

app.get('/api/invoices/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const invoice = await queryOne('SELECT * FROM invoices WHERE id = ?', [id]);
  if (!invoice) return res.status(404).json({ error: 'Invoice not found.' });

  const [items, creditNotes] = await Promise.all([
    queryAll('SELECT * FROM invoice_items WHERE invoice_id = ? ORDER BY id ASC', [id]),
    queryAll('SELECT * FROM credit_notes WHERE invoice_id = ? ORDER BY id DESC', [id]),
  ]);

  let vehicleInfo = null;
  if (invoice.job_card_id) {
    vehicleInfo = await queryOne(
      `SELECT jc.job_number, v.plate_number, v.brand, v.model, v.year, v.mileage
       FROM job_cards jc LEFT JOIN vehicles v ON v.id = jc.vehicle_id
       WHERE jc.id = ?`,
      [invoice.job_card_id]
    );
  }

  return res.json({ invoice, items, creditNotes, vehicleInfo });
});

app.post('/api/invoices', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const {
    invoiceType = 'counter_sale',
    jobCardId = null,
    customerId = null,
    customerName = 'Walk-in Customer',
    customerPhone = '',
    items = [],
    discountAmount = 0,
    taxAmount = 0,
    paidAmount = 0,
    paymentMethod = 'cash',
    notes = '',
  } = req.body || {};

  let resolvedCustomerName = String(customerName).trim() || 'Walk-in Customer';
  let resolvedCustomerPhone = String(customerPhone).trim();
  let resolvedCustomerType = 'walk_in';
  let resolvedCustomerId = customerId ? Number(customerId) : null;

  if (resolvedCustomerId) {
    const cust = await queryOne('SELECT * FROM customers WHERE id = ?', [resolvedCustomerId]);
    if (!cust) return res.status(404).json({ error: 'Customer not found.' });
    resolvedCustomerName = cust.name;
    resolvedCustomerPhone = cust.phone;
    resolvedCustomerType = cust.type;
  }

  const lineItems = [];

  if (invoiceType === 'service_bill' && jobCardId) {
    const jc = await queryOne(
      `SELECT jc.*, c.name AS c_name, c.phone AS c_phone, c.type AS c_type
       FROM job_cards jc JOIN customers c ON c.id = jc.customer_id WHERE jc.id = ?`,
      [Number(jobCardId)]
    );
    if (!jc) return res.status(404).json({ error: 'Job card not found.' });
    if (jc.invoice_id) return res.status(400).json({ error: 'This job card has already been billed.' });

    resolvedCustomerId = jc.customer_id;
    resolvedCustomerName = jc.c_name;
    resolvedCustomerPhone = jc.c_phone;
    resolvedCustomerType = jc.c_type;

    const jcParts = await queryAll('SELECT * FROM job_card_parts WHERE job_card_id = ?', [jc.id]);
    for (const p of jcParts) {
      lineItems.push({
        itemType: 'part',
        partId: p.part_id,
        description: `${p.part_code} — ${p.part_name}`,
        qty: Number(p.qty),
        unitPrice: Number(p.unit_price),
        lineTotal: Number(p.line_total),
      });
    }
    if (Number(jc.labor_charges) > 0) {
      lineItems.push({
        itemType: 'labor',
        partId: null,
        description: `Workshop Labor (${jc.work_types})`,
        qty: 1,
        unitPrice: Number(jc.labor_charges),
        lineTotal: Number(jc.labor_charges),
      });
    }
    if (lineItems.length === 0) {
      return res.status(400).json({ error: 'Job card has no parts or labor charges to bill.' });
    }
  } else {
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Add at least one part to create a counter sale invoice.' });
    }
    for (const raw of items) {
      const part = await queryOne('SELECT * FROM parts WHERE id = ?', [Number(raw.partId)]);
      if (!part) return res.status(404).json({ error: 'Selected part not found.' });
      const qty = Math.max(1, Math.floor(Number(raw.qty) || 1));
      if (Number(part.stock_qty) < qty) {
        return res.status(400).json({ error: `Insufficient stock for ${part.name} (Available: ${part.stock_qty}).` });
      }
      const unitPrice =
        raw.unitPrice !== undefined
          ? Number(raw.unitPrice)
          : resolvedCustomerType === 'shopkeeper'
          ? Number(part.wholesale_price)
          : Number(part.retail_price);

      lineItems.push({
        itemType: 'part',
        partId: part.id,
        partCode: part.code,
        rackLocation: part.rack_location,
        description: `${part.code} — ${part.name}`,
        qty,
        unitPrice,
        lineTotal: unitPrice * qty,
      });
    }
  }

  const subtotal = lineItems.reduce((sum, it) => sum + it.lineTotal, 0);
  const discount = Math.max(0, Number(discountAmount) || 0);
  const tax = Math.max(0, Number(taxAmount) || 0);
  const grandTotal = Math.max(0, subtotal - discount + tax);
  const paid = paymentMethod === 'udhaar' ? 0 : Math.min(grandTotal, Math.max(0, Number(paidAmount) ?? grandTotal));
  const due = Math.max(0, grandTotal - paid);

  if (due > 0 && !resolvedCustomerId) {
    return res.status(400).json({ error: 'Please select a registered Customer/Shopkeeper to record Udhaar balance.' });
  }

  let invoiceNumber = `INV-${Math.floor(100000 + Math.random() * 900000)}`;
  while (await queryOne('SELECT id FROM invoices WHERE invoice_number = ?', [invoiceNumber])) {
    invoiceNumber = `INV-${Math.floor(100000 + Math.random() * 900000)}`;
  }

  const invRes = await execute(
    `INSERT INTO invoices (
      invoice_number, invoice_type, job_card_id, customer_id, customer_name,
      customer_phone, customer_type, subtotal, discount_amount, tax_amount,
      grand_total, paid_amount, due_amount, payment_method, notes, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      invoiceNumber,
      invoiceType === 'service_bill' ? 'service_bill' : 'counter_sale',
      jobCardId ? Number(jobCardId) : null,
      resolvedCustomerId,
      resolvedCustomerName,
      resolvedCustomerPhone,
      resolvedCustomerType,
      subtotal,
      discount,
      tax,
      grandTotal,
      paid,
      due,
      String(paymentMethod),
      String(notes).trim(),
      req.user.username,
    ]
  );

  const invoiceId = invRes.lastInsertRowid;

  for (const it of lineItems) {
    await execute(
      `INSERT INTO invoice_items (invoice_id, item_type, part_id, description, qty, unit_price, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [invoiceId, it.itemType, it.partId, it.description, it.qty, it.unitPrice, it.lineTotal]
    );

    if (invoiceType === 'counter_sale' && it.partId) {
      await execute('UPDATE parts SET stock_qty = stock_qty - ? WHERE id = ?', [it.qty, it.partId]);
      await execute(
        `INSERT INTO stock_movements (part_id, movement_type, qty_change, from_location, notes, created_by)
         VALUES (?, 'sale', ?, ?, ?, ?)`,
        [it.partId, -it.qty, it.rackLocation || '', `Sold on ${invoiceNumber}`, req.user.username]
      );
    }
  }

  if (invoiceType === 'service_bill' && jobCardId) {
    await execute(
      "UPDATE job_cards SET invoice_id = ?, status = 'delivered', updated_at = datetime('now') WHERE id = ?",
      [invoiceId, Number(jobCardId)]
    );
  }

  // Record Udhaar if due > 0
  if (due > 0 && resolvedCustomerId) {
    await execute('UPDATE customers SET balance = balance + ? WHERE id = ?', [due, resolvedCustomerId]);
    await execute(
      `INSERT INTO ledger_entries (customer_id, entry_type, amount, payment_method, description, created_by)
       VALUES (?, 'debit', ?, 'udhaar', ?, ?)`,
      [resolvedCustomerId, due, `Invoice ${invoiceNumber} balance`, req.user.username]
    );
  }

  await logAudit({
    user: req.user,
    action: 'INVOICE_CREATE',
    entity: 'invoices',
    entityId: invoiceId,
    details: `${invoiceNumber} (${resolvedCustomerName}): Total PKR ${grandTotal}, Paid PKR ${paid}, Due PKR ${due}`,
  });

  const created = await queryOne('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
  return res.status(201).json(created);
});

app.post('/api/invoices/:id/return', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const invoiceId = Number(req.params.id);
  const { partId = null, partName, qty = 1, refundAmount, reason = 'Customer return' } = req.body || {};

  const invoice = await queryOne('SELECT * FROM invoices WHERE id = ?', [invoiceId]);
  if (!invoice) return res.status(404).json({ error: 'Invoice not found.' });

  const numQty = Math.max(1, Math.floor(Number(qty) || 1));
  const numRefund = Math.max(0, Number(refundAmount) || 0);
  if (!partName || numRefund <= 0) {
    return res.status(400).json({ error: 'Part name and positive refund amount are required.' });
  }

  let cnNumber = `CN-${Math.floor(100000 + Math.random() * 900000)}`;
  while (await queryOne('SELECT id FROM credit_notes WHERE credit_note_number = ?', [cnNumber])) {
    cnNumber = `CN-${Math.floor(100000 + Math.random() * 900000)}`;
  }

  const cnRes = await execute(
    `INSERT INTO credit_notes (credit_note_number, invoice_id, part_id, part_name, qty, refund_amount, reason, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [cnNumber, invoiceId, partId ? Number(partId) : null, String(partName), numQty, numRefund, String(reason).trim(), req.user.username]
  );

  // Restore stock if linked to an inventory part
  if (partId) {
    await execute('UPDATE parts SET stock_qty = stock_qty + ? WHERE id = ?', [numQty, Number(partId)]);
    await execute(
      `INSERT INTO stock_movements (part_id, movement_type, qty_change, notes, created_by)
       VALUES (?, 'return', ?, ?, ?)`,
      [Number(partId), numQty, `Sales return ${cnNumber} (${invoice.invoice_number})`, req.user.username]
    );
  }

  // Adjust Udhaar ledger if registered customer
  if (invoice.customer_id) {
    await execute('UPDATE customers SET balance = MAX(0, balance - ?) WHERE id = ?', [numRefund, Number(invoice.customer_id)]);
    await execute(
      `INSERT INTO ledger_entries (customer_id, entry_type, amount, payment_method, description, created_by)
       VALUES (?, 'credit', ?, 'return', ?, ?)`,
      [Number(invoice.customer_id), numRefund, `Credit Note ${cnNumber} (${invoice.invoice_number})`, req.user.username]
    );
  }

  await logAudit({
    user: req.user,
    action: 'SALES_RETURN',
    entity: 'credit_notes',
    entityId: cnRes.lastInsertRowid,
    details: `${cnNumber} on ${invoice.invoice_number}: ${numQty}x ${partName}, PKR ${numRefund}`,
  });

  const created = await queryOne('SELECT * FROM credit_notes WHERE id = ?', [cnRes.lastInsertRowid]);
  return res.status(201).json(created);
});

// Also log part price changes when updated manually via PATCH /api/parts/:id
app.get('/api/parts/price-history', requireAuth, async (req, res) => {
  const rows = await queryAll('SELECT * FROM part_price_history ORDER BY id DESC LIMIT 100');
  if (req.user.role === 'owner') return res.json(rows);
  return res.json(
    rows.map(({ old_purchase_price: _op, new_purchase_price: _np, ...rest }) => rest)
  );
});

// ==========================================
// 8. SUPPLIERS & PURCHASE BILLS (PHASE 3)
// ==========================================
app.get('/api/suppliers', requireAuth, async (_req, res) => {
  const rows = await queryAll('SELECT * FROM suppliers ORDER BY id DESC');
  res.json(rows);
});

app.post('/api/suppliers', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const { name, company = '', phone, address = '', openingBalance = 0 } = req.body || {};
  if (!name || !phone) {
    return res.status(400).json({ error: 'Supplier name and phone are required.' });
  }
  const openBal = Number(openingBalance) || 0;
  const result = await execute(
    'INSERT INTO suppliers (name, company, phone, address, balance) VALUES (?, ?, ?, ?, ?)',
    [String(name).trim(), String(company).trim(), String(phone).trim(), String(address).trim(), openBal]
  );
  if (openBal !== 0) {
    await execute(
      `INSERT INTO supplier_ledger (supplier_id, entry_type, amount, payment_method, description, created_by)
       VALUES (?, 'bill', ?, 'credit', 'Opening payable balance', ?)`,
      [result.lastInsertRowid, Math.abs(openBal), req.user.username]
    );
  }
  const created = await queryOne('SELECT * FROM suppliers WHERE id = ?', [result.lastInsertRowid]);
  await logAudit({
    user: req.user,
    action: 'CREATE',
    entity: 'suppliers',
    entityId: created.id,
    details: `Added supplier ${created.name} (${created.company})`,
  });
  return res.status(201).json(created);
});

app.get('/api/suppliers/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const supplier = await queryOne('SELECT * FROM suppliers WHERE id = ?', [id]);
  if (!supplier) return res.status(404).json({ error: 'Supplier not found.' });
  const [ledger, bills] = await Promise.all([
    queryAll('SELECT * FROM supplier_ledger WHERE supplier_id = ? ORDER BY id DESC', [id]),
    queryAll('SELECT * FROM purchase_bills WHERE supplier_id = ? ORDER BY id DESC', [id]),
  ]);
  return res.json({ supplier, ledger, bills });
});

app.post('/api/suppliers/:id/payment', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const supplierId = Number(req.params.id);
  const supplier = await queryOne('SELECT * FROM suppliers WHERE id = ?', [supplierId]);
  if (!supplier) return res.status(404).json({ error: 'Supplier not found.' });

  const { amount, paymentMethod = 'cash', description = 'Supplier payment' } = req.body || {};
  const numAmt = Number(amount);
  if (!numAmt || numAmt <= 0) {
    return res.status(400).json({ error: 'Positive payment amount is required.' });
  }

  await execute('UPDATE suppliers SET balance = MAX(0, balance - ?) WHERE id = ?', [numAmt, supplierId]);
  await execute(
    `INSERT INTO supplier_ledger (supplier_id, entry_type, amount, payment_method, description, created_by)
     VALUES (?, 'payment', ?, ?, ?, ?)`,
    [supplierId, numAmt, String(paymentMethod), String(description).trim(), req.user.username]
  );

  await logAudit({
    user: req.user,
    action: 'SUPPLIER_PAYMENT',
    entity: 'suppliers',
    entityId: supplierId,
    details: `Paid PKR ${numAmt} to ${supplier.name} (${paymentMethod})`,
  });

  const updated = await queryOne('SELECT * FROM suppliers WHERE id = ?', [supplierId]);
  return res.status(201).json(updated);
});

app.get('/api/purchases', requireAuth, async (_req, res) => {
  const rows = await queryAll('SELECT * FROM purchase_bills ORDER BY id DESC LIMIT 100');
  res.json(rows);
});

app.get('/api/purchases/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const bill = await queryOne('SELECT * FROM purchase_bills WHERE id = ?', [id]);
  if (!bill) return res.status(404).json({ error: 'Purchase bill not found.' });
  const items = await queryAll('SELECT * FROM purchase_items WHERE purchase_bill_id = ? ORDER BY id ASC', [id]);
  const supplier = await queryOne('SELECT * FROM suppliers WHERE id = ?', [bill.supplier_id]);
  return res.json({ bill, items, supplier });
});

app.post('/api/purchases', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const { supplierId, items = [], paidAmount = 0, notes = '' } = req.body || {};
  if (!supplierId || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Supplier and at least one part item are required.' });
  }

  const supplier = await queryOne('SELECT * FROM suppliers WHERE id = ?', [Number(supplierId)]);
  if (!supplier) return res.status(404).json({ error: 'Supplier not found.' });

    const resolvedItems = [];
  for (const raw of items) {
    const part = await queryOne('SELECT * FROM parts WHERE id = ?', [Number(raw.partId)]);
    if (!part) return res.status(404).json({ error: 'Part not found.' });
    const qty = Math.max(1, Math.floor(Number(raw.qty) || 1));
    const unitCost = Math.max(0, Number(raw.unitCost) ?? Number(part.purchase_price));
    const weightVal = raw.weightValue !== undefined ? Math.max(0, Number(raw.weightValue) || 0) : Number(part.weight_value || 0);
    const rawWUnit = raw.weightUnit || part.weight_unit || 'kg';
    const weightUnit = rawWUnit === 'g' ? 'g' : rawWUnit === 'L' ? 'L' : 'kg';
    const weightKgTotal =
      weightUnit === 'L' ? 0 : (weightUnit === 'g' ? weightVal / 1000 : weightVal) * qty;

    resolvedItems.push({
      part,
      qty,
      unitCost,
      weightVal,
      weightUnit,
      weightKgTotal,
      newRetailPrice: raw.newRetailPrice !== undefined ? Number(raw.newRetailPrice) : Number(part.retail_price),
      lineTotal: qty * unitCost,
    });
  }

  const totalAmount = resolvedItems.reduce((s, x) => s + x.lineTotal, 0);
  const totalWeightKg = Number(resolvedItems.reduce((s, x) => s + x.weightKgTotal, 0).toFixed(3));
  const paid = Math.min(totalAmount, Math.max(0, Number(paidAmount) || 0));
  const due = Math.max(0, totalAmount - paid);

  let billNumber = `PB-${Math.floor(100000 + Math.random() * 900000)}`;
  while (await queryOne('SELECT id FROM purchase_bills WHERE bill_number = ?', [billNumber])) {
    billNumber = `PB-${Math.floor(100000 + Math.random() * 900000)}`;
  }

  const pbRes = await execute(
    `INSERT INTO purchase_bills (bill_number, supplier_id, supplier_name, total_weight_kg, total_amount, paid_amount, due_amount, notes, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [billNumber, supplier.id, supplier.company || supplier.name, totalWeightKg, totalAmount, paid, due, String(notes).trim(), req.user.username]
  );

  for (const item of resolvedItems) {
    await execute(
      `INSERT INTO purchase_items (purchase_bill_id, part_id, part_code, part_name, qty, weight_value, weight_unit, unit_cost, line_total)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [pbRes.lastInsertRowid, item.part.id, item.part.code, item.part.name, item.qty, item.weightVal, item.weightUnit, item.unitCost, item.lineTotal]
    );

    // Auto-increase stock
    await execute(
      'UPDATE parts SET stock_qty = stock_qty + ?, purchase_price = ?, retail_price = ? WHERE id = ?',
      [item.qty, item.unitCost, item.newRetailPrice, item.part.id]
    );

    await execute(
      `INSERT INTO stock_movements (part_id, movement_type, qty_change, to_location, notes, created_by)
       VALUES (?, 'restock', ?, ?, ?, ?)`,
      [item.part.id, item.qty, item.part.rack_location || '', `Purchase ${billNumber}`, req.user.username]
    );

    // Log price history if cost or retail changed
    if (
      Number(item.part.purchase_price) !== item.unitCost ||
      Number(item.part.retail_price) !== item.newRetailPrice
    ) {
      await execute(
        `INSERT INTO part_price_history (part_id, part_code, part_name, old_purchase_price, new_purchase_price, old_retail_price, new_retail_price, changed_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          item.part.id,
          item.part.code,
          item.part.name,
          Number(item.part.purchase_price),
          item.unitCost,
          Number(item.part.retail_price),
          item.newRetailPrice,
          req.user.username,
        ]
      );
    }
  }

  if (due > 0) {
    await execute('UPDATE suppliers SET balance = balance + ? WHERE id = ?', [due, supplier.id]);
    await execute(
      `INSERT INTO supplier_ledger (supplier_id, entry_type, amount, payment_method, description, created_by)
       VALUES (?, 'bill', ?, 'credit', ?, ?)`,
      [supplier.id, due, `Purchase Bill ${billNumber} payable`, req.user.username]
    );
  }

  await logAudit({
    user: req.user,
    action: 'PURCHASE_BILL',
    entity: 'purchase_bills',
    entityId: pbRes.lastInsertRowid,
    details: `${billNumber} (${supplier.name}): Total PKR ${totalAmount}, Due PKR ${due}`,
  });

  const created = await queryOne('SELECT * FROM purchase_bills WHERE id = ?', [pbRes.lastInsertRowid]);
  return res.status(201).json(created);
});

// ==========================================
// 9. EXPENSES, P&L & STOCK REPORTS (PHASE 3)
// ==========================================
app.get('/api/expenses', requireAuth, async (req, res) => {
  const from = String(req.query.from || '');
  const to = String(req.query.to || '');
  let rows = await queryAll('SELECT * FROM expenses ORDER BY expense_date DESC, id DESC LIMIT 200');
  if (from) rows = rows.filter((r) => r.expense_date >= from);
  if (to) rows = rows.filter((r) => r.expense_date <= to);
  res.json(rows);
});

app.post('/api/expenses', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const { category = 'Misc', description, amount, expenseDate, paymentMethod = 'cash' } = req.body || {};
  const numAmt = Number(amount);
  if (!description || !numAmt || numAmt <= 0 || !expenseDate) {
    return res.status(400).json({ error: 'Category, description, positive amount, and date are required.' });
  }
  const result = await execute(
    'INSERT INTO expenses (category, description, amount, expense_date, payment_method, created_by) VALUES (?, ?, ?, ?, ?, ?)',
    [String(category), String(description).trim(), numAmt, String(expenseDate), String(paymentMethod), req.user.username]
  );
  const created = await queryOne('SELECT * FROM expenses WHERE id = ?', [result.lastInsertRowid]);
  await logAudit({
    user: req.user,
    action: 'EXPENSE',
    entity: 'expenses',
    entityId: created.id,
    details: `${category}: PKR ${numAmt} (${description})`,
  });
  return res.status(201).json(created);
});

app.delete('/api/expenses/:id', requireAuth, requireRole('owner'), async (req, res) => {
  const id = Number(req.params.id);
  const info = await execute('DELETE FROM expenses WHERE id = ?', [id]);
  if (info.rowsAffected === 0) return res.status(404).json({ error: 'Expense not found.' });
  await logAudit({ user: req.user, action: 'DELETE', entity: 'expenses', entityId: id, details: `Deleted expense #${id}` });
  return res.json({ deleted: true, id });
});

app.get('/api/reports/financial', requireAuth, async (req, res) => {
  const from = String(req.query.from || '');
  const to = String(req.query.to || '');

  const batchQueries = [
    'SELECT * FROM invoices',
    'SELECT * FROM credit_notes',
    'SELECT * FROM expenses',
    'SELECT COALESCE(SUM(balance), 0) AS total FROM customers WHERE balance > 0',
    'SELECT COALESCE(SUM(balance), 0) AS total FROM suppliers WHERE balance > 0',
    `SELECT ii.part_id, p.code, p.name, p.stock_qty, SUM(ii.qty) AS total_sold, SUM(ii.line_total) AS revenue
     FROM invoice_items ii JOIN parts p ON p.id = ii.part_id
     WHERE ii.item_type = 'part' AND ii.part_id IS NOT NULL
     GROUP BY ii.part_id ORDER BY total_sold DESC LIMIT 10`,
    `SELECT p.id, p.code, p.name, p.stock_qty, p.rack_location, p.retail_price
     FROM parts p
     WHERE p.stock_qty > 0
       AND p.id NOT IN (SELECT DISTINCT part_id FROM invoice_items WHERE part_id IS NOT NULL)
     ORDER BY p.stock_qty DESC LIMIT 10`,
  ];

  if (req.user.role === 'owner') {
    batchQueries.push(`
      SELECT COALESCE(SUM(ii.qty * p.purchase_price), 0) AS cogs
      FROM invoice_items ii
      JOIN parts p ON p.id = ii.part_id
      JOIN invoices inv ON inv.id = ii.invoice_id
      WHERE ii.item_type = 'part'
        ${from ? `AND date(inv.created_at) >= '${from.replace(/[^0-9-]/g, '')}'` : ''}
        ${to ? `AND date(inv.created_at) <= '${to.replace(/[^0-9-]/g, '')}'` : ''}
    `);
  }

  const results = await client.batch(batchQueries, 'read');

  let invoices = results[0].rows.map((r) => ({ ...r }));
  let returns = results[1].rows.map((r) => ({ ...r }));
  let expenses = results[2].rows.map((r) => ({ ...r }));

  if (from) {
    invoices = invoices.filter((i) => String(i.created_at).slice(0, 10) >= from);
    returns = returns.filter((r) => String(r.created_at).slice(0, 10) >= from);
    expenses = expenses.filter((e) => String(e.expense_date) >= from);
  }
  if (to) {
    invoices = invoices.filter((i) => String(i.created_at).slice(0, 10) <= to);
    returns = returns.filter((r) => String(r.created_at).slice(0, 10) <= to);
    expenses = expenses.filter((e) => String(e.expense_date) <= to);
  }

  const totalSales = invoices.reduce((s, i) => s + Number(i.grand_total), 0);
  const totalCollected = invoices.reduce((s, i) => s + Number(i.paid_amount), 0);
  const totalReturns = returns.reduce((s, r) => s + Number(r.refund_amount), 0);
  const totalExpenses = expenses.reduce((s, e) => s + Number(e.amount), 0);

  const payload = {
    totalSales,
    totalCollected,
    totalReturns,
    totalExpenses,
    totalReceivables: Number(results[3].rows[0]?.total ?? 0),
    totalPayables: Number(results[4].rows[0]?.total ?? 0),
    invoiceCount: invoices.length,
    fastMovingParts: results[5].rows.map((r) => ({ ...r })),
    deadStockParts: results[6].rows.map((r) => ({ ...r })),
  };

  if (req.user.role === 'owner' && results[7]) {
    const cogs = Number(results[7].rows[0]?.cogs ?? 0);
    payload.cogs = cogs;
    payload.netProfit = totalSales - totalReturns - cogs - totalExpenses;
  }

  return res.json(payload);
});

// ==========================================
// 10. STAFF, ATTENDANCE & COMMISSION (PHASE 3)
// ==========================================
app.get('/api/staff', requireAuth, async (_req, res) => {
  const rows = await queryAll('SELECT * FROM staff_profiles ORDER BY id ASC');
  res.json(rows);
});

app.post('/api/staff', requireAuth, requireRole('owner'), async (req, res) => {
  const { name, phone = '', roleTitle = 'Mechanic', baseSalary = 0, commissionPercent = 0 } = req.body || {};
  if (!name) return res.status(400).json({ error: 'Staff name is required.' });
  const result = await execute(
    'INSERT INTO staff_profiles (name, phone, role_title, base_salary, commission_percent) VALUES (?, ?, ?, ?, ?)',
    [String(name).trim(), String(phone).trim(), String(roleTitle).trim(), Number(baseSalary) || 0, Number(commissionPercent) || 0]
  );
  const created = await queryOne('SELECT * FROM staff_profiles WHERE id = ?', [result.lastInsertRowid]);
  await logAudit({ user: req.user, action: 'CREATE', entity: 'staff_profiles', entityId: created.id, details: `Added staff ${created.name}` });
  return res.status(201).json(created);
});

app.patch('/api/staff/:id', requireAuth, requireRole('owner'), async (req, res) => {
  const id = Number(req.params.id);
  const existing = await queryOne('SELECT * FROM staff_profiles WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Staff member not found.' });

  const {
    name = existing.name,
    phone = existing.phone,
    roleTitle = existing.role_title,
    baseSalary = existing.base_salary,
    commissionPercent = existing.commission_percent,
    active = existing.active,
  } = req.body || {};

  if (!String(name).trim()) {
    return res.status(400).json({ error: 'Staff name is required.' });
  }

  await execute(
    `UPDATE staff_profiles
     SET name = ?, phone = ?, role_title = ?, base_salary = ?, commission_percent = ?, active = ?
     WHERE id = ?`,
    [
      String(name).trim(),
      String(phone).trim(),
      String(roleTitle).trim(),
      Number(baseSalary) || 0,
      Number(commissionPercent) || 0,
      active ? 1 : 0,
      id,
    ]
  );

  const updated = await queryOne('SELECT * FROM staff_profiles WHERE id = ?', [id]);
  await logAudit({
    user: req.user,
    action: 'UPDATE',
    entity: 'staff_profiles',
    entityId: id,
    details: `Updated staff ${updated.name} (Salary: ${updated.base_salary}, Comm: ${updated.commission_percent}%)`,
  });
  return res.json(updated);
});

app.delete('/api/staff/:id', requireAuth, requireRole('owner'), async (req, res) => {
  const id = Number(req.params.id);
  const existing = await queryOne('SELECT name FROM staff_profiles WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Staff member not found.' });
  await execute('DELETE FROM staff_profiles WHERE id = ?', [id]);
  await logAudit({
    user: req.user,
    action: 'DELETE',
    entity: 'staff_profiles',
    entityId: id,
    details: `Deleted staff ${existing.name}`,
  });
  return res.json({ deleted: true, id });
});

app.get('/api/staff/attendance/report', requireAuth, async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const defaultFrom = `${today.slice(0, 7)}-01`;
  const from = String(req.query.from || defaultFrom);
  const to = String(req.query.to || today);

  const [staff, records] = await Promise.all([
    queryAll('SELECT * FROM staff_profiles ORDER BY id ASC'),
    queryAll(
      'SELECT * FROM staff_attendance WHERE attendance_date >= ? AND attendance_date <= ? ORDER BY attendance_date DESC',
      [from, to]
    ),
  ]);

  const summary = staff.map((s) => {
    const mine = records.filter((r) => Number(r.staff_id) === Number(s.id));
    return {
      id: s.id,
      name: s.name,
      role_title: s.role_title,
      phone: s.phone,
      present: mine.filter((m) => m.status === 'present').length,
      half_day: mine.filter((m) => m.status === 'half_day').length,
      leave: mine.filter((m) => m.status === 'leave').length,
      absent: mine.filter((m) => m.status === 'absent').length,
      total_marked: mine.length,
    };
  });

  res.json({ from, to, summary });
});

app.get('/api/staff/attendance', requireAuth, async (req, res) => {
  const date = String(req.query.date || new Date().toISOString().slice(0, 10));
  const staff = await queryAll('SELECT * FROM staff_profiles WHERE active = 1 ORDER BY id ASC');
  const marks = await queryAll('SELECT * FROM staff_attendance WHERE attendance_date = ?', [date]);

  const merged = staff.map((s) => {
    const m = marks.find((x) => Number(x.staff_id) === Number(s.id));
    return {
      ...s,
      attendance_date: date,
      attendance_status: m?.status || null,
    };
  });
  res.json(merged);
});

app.post('/api/staff/attendance', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const { staffId, date, status } = req.body || {};
  if (!staffId || !date || !['present', 'absent', 'half_day', 'leave'].includes(status)) {
    return res.status(400).json({ error: 'staffId, date, and valid status are required.' });
  }

  const existing = await queryOne(
    'SELECT id FROM staff_attendance WHERE staff_id = ? AND attendance_date = ?',
    [Number(staffId), String(date)]
  );
  if (existing) {
    await execute(
      'UPDATE staff_attendance SET status = ?, marked_by = ? WHERE id = ?',
      [status, req.user.username, existing.id]
    );
  } else {
    await execute(
      'INSERT INTO staff_attendance (staff_id, attendance_date, status, marked_by) VALUES (?, ?, ?, ?)',
      [Number(staffId), String(date), status, req.user.username]
    );
  }
  return res.json({ ok: true, staffId: Number(staffId), date, status });
});

app.get('/api/staff/performance', requireAuth, async (_req, res) => {
  const staff = await queryAll('SELECT * FROM staff_profiles WHERE active = 1 ORDER BY id ASC');
  const jobs = await queryAll("SELECT assigned_mechanic_name, labor_charges, status FROM job_cards WHERE status IN ('completed', 'delivered')");

  const summary = staff.map((s) => {
    const myJobs = jobs.filter(
      (j) => (j.assigned_mechanic_name || '').toLowerCase() === s.name.toLowerCase()
    );
    const totalLabor = myJobs.reduce((sum, j) => sum + Number(j.labor_charges || 0), 0);
    const commissionEarned = Math.round((totalLabor * Number(s.commission_percent || 0)) / 100);
    return {
      ...s,
      completed_jobs: myJobs.length,
      total_labor: totalLabor,
      commission_earned: commissionEarned,
      estimated_payout: Number(s.base_salary || 0) + commissionEarned,
    };
  });

  res.json(summary);
});

// ==========================================
// 11. SERVICE REMINDERS, JOB PHOTOS & BACKUP (PHASE 4)
// ==========================================
app.get('/api/reminders', requireAuth, async (req, res) => {
  const status = String(req.query.status || 'all');
  let rows = await queryAll('SELECT * FROM service_reminders ORDER BY due_date ASC, id DESC');
  if (status !== 'all') {
    rows = rows.filter((r) => r.status === status);
  }
  res.json(rows);
});

app.post('/api/reminders', requireAuth, async (req, res) => {
  const {
    customerId = null,
    vehicleId = null,
    customerName,
    customerPhone,
    plateNumber = '',
    serviceType,
    dueDate,
    dueMileage = 0,
    notes = '',
  } = req.body || {};

  if (!customerName || !customerPhone || !serviceType || !dueDate) {
    return res.status(400).json({ error: 'Customer name, phone, service type, and due date are required.' });
  }

  const result = await execute(
    `INSERT INTO service_reminders (
      customer_id, vehicle_id, customer_name, customer_phone, plate_number,
      service_type, due_date, due_mileage, status, notes, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    [
      customerId ? Number(customerId) : null,
      vehicleId ? Number(vehicleId) : null,
      String(customerName).trim(),
      String(customerPhone).trim(),
      String(plateNumber).trim().toUpperCase(),
      String(serviceType).trim(),
      String(dueDate),
      Number(dueMileage) || 0,
      String(notes).trim(),
      req.user.username,
    ]
  );

  const created = await queryOne('SELECT * FROM service_reminders WHERE id = ?', [result.lastInsertRowid]);
  await logAudit({
    user: req.user,
    action: 'CREATE',
    entity: 'service_reminders',
    entityId: created.id,
    details: `${created.customer_name} (${created.plate_number}): ${created.service_type} due ${created.due_date}`,
  });
  return res.status(201).json(created);
});

app.patch('/api/reminders/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  if (!['pending', 'sent', 'completed'].includes(status)) {
    return res.status(400).json({ error: 'Invalid reminder status.' });
  }
  const info = await execute('UPDATE service_reminders SET status = ? WHERE id = ?', [status, id]);
  if (info.rowsAffected === 0) return res.status(404).json({ error: 'Reminder not found.' });
  const updated = await queryOne('SELECT * FROM service_reminders WHERE id = ?', [id]);
  return res.json(updated);
});

app.delete('/api/reminders/:id', requireAuth, requireRole('owner', 'cashier'), async (req, res) => {
  const id = Number(req.params.id);
  const info = await execute('DELETE FROM service_reminders WHERE id = ?', [id]);
  if (info.rowsAffected === 0) return res.status(404).json({ error: 'Reminder not found.' });
  return res.json({ deleted: true, id });
});

app.get('/api/job-cards/:id/photos', requireAuth, async (req, res) => {
  const jobCardId = Number(req.params.id);
  const rows = await queryAll(
    'SELECT * FROM job_card_photos WHERE job_card_id = ? ORDER BY id DESC',
    [jobCardId]
  );
  res.json(rows);
});

app.post('/api/job-cards/:id/photos', requireAuth, async (req, res) => {
  const jobCardId = Number(req.params.id);
  const { photoType = 'before', imageData, caption = '' } = req.body || {};
  if (!['before', 'after'].includes(photoType) || !imageData) {
    return res.status(400).json({ error: 'Valid photoType and imageData are required.' });
  }
  const jc = await queryOne('SELECT id, job_number FROM job_cards WHERE id = ?', [jobCardId]);
  if (!jc) return res.status(404).json({ error: 'Job card not found.' });

  const result = await execute(
    'INSERT INTO job_card_photos (job_card_id, photo_type, image_data, caption, uploaded_by) VALUES (?, ?, ?, ?, ?)',
    [jobCardId, photoType, String(imageData), String(caption).trim(), req.user.username]
  );
  const created = await queryOne('SELECT * FROM job_card_photos WHERE id = ?', [result.lastInsertRowid]);
  await logAudit({
    user: req.user,
    action: 'JOB_PHOTO',
    entity: 'job_cards',
    entityId: jobCardId,
    details: `Uploaded ${photoType} photo for ${jc.job_number}`,
  });
  return res.status(201).json(created);
});

app.delete('/api/job-cards/:id/photos/:photoId', requireAuth, async (req, res) => {
  const jobCardId = Number(req.params.id);
  const photoId = Number(req.params.photoId);
  const info = await execute(
    'DELETE FROM job_card_photos WHERE id = ? AND job_card_id = ?',
    [photoId, jobCardId]
  );
  if (info.rowsAffected === 0) return res.status(404).json({ error: 'Photo not found.' });
  return res.json({ deleted: true, id: photoId });
});

app.get('/api/backup/export', requireAuth, requireRole('owner'), async (req, res) => {
  const tables = [
    'appointments',
    'inquiries',
    'testimonials',
    'customers',
    'vehicles',
    'ledger_entries',
    'parts',
    'stock_movements',
    'job_cards',
    'job_card_parts',
    'invoices',
    'invoice_items',
    'credit_notes',
    'suppliers',
    'supplier_ledger',
    'purchase_bills',
    'purchase_items',
    'part_price_history',
    'expenses',
    'staff_profiles',
    'staff_attendance',
    'service_reminders',
    'audit_logs',
  ];

  const batchResults = await client.batch(
    tables.map((t) => `SELECT * FROM ${t}`),
    'read'
  );

  const backup = {
    exportedAt: new Date().toISOString(),
    exportedBy: req.user.username,
    database: process.env.TURSO_DATABASE_URL ? 'turso-libsql' : 'sqlite',
    tables: {},
  };

  tables.forEach((t, idx) => {
    backup.tables[t] = batchResults[idx].rows.map((r) => ({ ...r }));
  });

  await logAudit({
    user: req.user,
    action: 'BACKUP_EXPORT',
    entity: 'system',
    details: 'Owner downloaded full database JSON backup',
  });

  res.setHeader('Content-Disposition', `attachment; filename="hypertune-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  return res.json(backup);
});

// Serve built frontend in production if dist/ exists (local/VPS)
const distDir = path.resolve(__dirname, '../dist');
if (!process.env.VERCEL && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`HyperTune ERP + SQLite/Turso API running on http://localhost:${PORT}`);
  });
}

export default app;
