import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureDbReady, execute, logAudit, queryAll, queryOne } from './db.mjs';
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
  const appointments = (await queryOne('SELECT COUNT(*) AS cnt FROM appointments'))?.cnt ?? 0;
  const inquiries = (await queryOne('SELECT COUNT(*) AS cnt FROM inquiries'))?.cnt ?? 0;
  const testimonials = (await queryOne('SELECT COUNT(*) AS cnt FROM testimonials'))?.cnt ?? 0;
  const parts = (await queryOne('SELECT COUNT(*) AS cnt FROM parts'))?.cnt ?? 0;
  const customers = (await queryOne('SELECT COUNT(*) AS cnt FROM customers'))?.cnt ?? 0;

  res.json({
    ok: true,
    database: process.env.TURSO_DATABASE_URL ? 'turso-libsql' : 'sqlite',
    counts: {
      appointments: Number(appointments),
      inquiries: Number(inquiries),
      testimonials: Number(testimonials),
      parts: Number(parts),
      customers: Number(customers),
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
  const [totalParts, lowStock, totalCustomers, totalReceivables, pendingAppts, newInquiries] =
    await Promise.all([
      queryOne('SELECT COUNT(*) AS cnt FROM parts'),
      queryOne('SELECT COUNT(*) AS cnt FROM parts WHERE stock_qty <= min_stock_alert'),
      queryOne('SELECT COUNT(*) AS cnt FROM customers'),
      queryOne('SELECT COALESCE(SUM(balance), 0) AS total FROM customers WHERE balance > 0'),
      queryOne("SELECT COUNT(*) AS cnt FROM appointments WHERE status = 'pending'"),
      queryOne("SELECT COUNT(*) AS cnt FROM inquiries WHERE status = 'new'"),
    ]);

  res.json({
    totalParts: Number(totalParts?.cnt ?? 0),
    lowStockCount: Number(lowStock?.cnt ?? 0),
    totalCustomers: Number(totalCustomers?.cnt ?? 0),
    totalReceivables: Number(totalReceivables?.total ?? 0),
    pendingAppointments: Number(pendingAppts?.cnt ?? 0),
    newInquiries: Number(newInquiries?.cnt ?? 0),
  });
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
    rows = rows.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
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

  const safePurchase = req.user.role === 'owner' ? Number(purchasePrice) || 0 : 0;
  const result = await execute(
    `INSERT INTO parts (
      code, name, brand, compatible_vehicle, rack_location,
      purchase_price, retail_price, wholesale_price, stock_qty, min_stock_alert
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      cleanCode,
      String(name).trim(),
      String(brand).trim(),
      String(compatibleVehicle).trim(),
      String(rackLocation).trim(),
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
    name = existing.name,
    brand = existing.brand,
    compatibleVehicle = existing.compatible_vehicle,
    rackLocation = existing.rack_location,
    purchasePrice,
    retailPrice = existing.retail_price,
    wholesalePrice = existing.wholesale_price,
    minStockAlert = existing.min_stock_alert,
  } = req.body || {};

  const nextPurchase =
    req.user.role === 'owner' && purchasePrice !== undefined
      ? Number(purchasePrice)
      : Number(existing.purchase_price);

  await execute(
    `UPDATE parts SET
      name = ?, brand = ?, compatible_vehicle = ?, rack_location = ?,
      purchase_price = ?, retail_price = ?, wholesale_price = ?, min_stock_alert = ?
     WHERE id = ?`,
    [
      String(name).trim(),
      String(brand).trim(),
      String(compatibleVehicle).trim(),
      String(rackLocation).trim(),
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
    details: `Updated part ${updated.code}`,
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
         purchase_price = ?, retail_price = ?, wholesale_price = ?, stock_qty = ?, min_stock_alert = ?
         WHERE id = ?`,
        [
          name,
          brand,
          compatibleVehicle,
          rackLocation,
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
        `INSERT INTO parts (code, name, brand, compatible_vehicle, rack_location, purchase_price, retail_price, wholesale_price, stock_qty, min_stock_alert)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [code, name, brand, compatibleVehicle, rackLocation, purchasePrice, retailPrice, wholesalePrice, stockQty, minStockAlert]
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
