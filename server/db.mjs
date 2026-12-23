import { createClient } from '@libsql/client';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { hashPassword } from './auth.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getClientConfig() {
  if (process.env.TURSO_DATABASE_URL) {
    return {
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    };
  }
  if (process.env.VERCEL) {
    return { url: 'file:/tmp/hypertune.db' };
  }
  const localPath = path.join(__dirname, 'hypertune.db').replace(/\\/g, '/');
  return { url: `file:${localPath}` };
}

export const client = createClient(getClientConfig());

export async function queryAll(sql, args = []) {
  const res = await client.execute({ sql, args });
  return res.rows.map((r) => ({ ...r }));
}

export async function queryOne(sql, args = []) {
  const res = await client.execute({ sql, args });
  return res.rows[0] ? { ...res.rows[0] } : null;
}

export async function execute(sql, args = []) {
  const res = await client.execute({ sql, args });
  return {
    rowsAffected: res.rowsAffected,
    lastInsertRowid: res.lastInsertRowid !== undefined ? Number(res.lastInsertRowid) : null,
  };
}

export async function logAudit({ user, action, entity, entityId = null, details = '' }) {
  try {
    await execute(
      `INSERT INTO audit_logs (user_id, username, role, action, entity, entity_id, details)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        user?.id ?? null,
        user?.username ?? 'system',
        user?.role ?? 'system',
        action,
        entity,
        entityId !== null ? String(entityId) : null,
        typeof details === 'string' ? details : JSON.stringify(details),
      ]
    );
  } catch {
    // Do not break main operation if audit insert fails
  }
}

let initPromise = null;

export function ensureDbReady() {
  if (!initPromise) {
    initPromise = runMigrationsAndSeed().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

async function runMigrationsAndSeed() {
  const statements = [
    `CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_id TEXT NOT NULL UNIQUE,
      brand TEXT NOT NULL,
      model_variant TEXT DEFAULT '',
      model_year TEXT NOT NULL,
      powertrain TEXT NOT NULL,
      service_slug TEXT NOT NULL,
      service_title TEXT NOT NULL,
      branch TEXT NOT NULL,
      preferred_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS testimonials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      vehicle TEXT NOT NULL,
      service TEXT NOT NULL,
      rating INTEGER NOT NULL DEFAULT 5,
      quote TEXT NOT NULL,
      date_label TEXT NOT NULL DEFAULT 'Just now',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('owner', 'cashier', 'mechanic')),
      password_hash TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      username TEXT NOT NULL,
      role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity TEXT NOT NULL,
      entity_id TEXT,
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL DEFAULT 'retail' CHECK(type IN ('retail', 'shopkeeper', 'walk_in')),
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      balance REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      plate_number TEXT NOT NULL,
      brand TEXT NOT NULL,
      model TEXT NOT NULL,
      year TEXT DEFAULT '',
      chassis_no TEXT DEFAULT '',
      color TEXT DEFAULT '',
      mileage INTEGER DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS ledger_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      entry_type TEXT NOT NULL CHECK(entry_type IN ('debit', 'credit')),
      amount REAL NOT NULL,
      payment_method TEXT DEFAULT 'cash',
      description TEXT NOT NULL,
      created_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS parts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      brand TEXT DEFAULT '',
      compatible_vehicle TEXT DEFAULT '',
      rack_location TEXT DEFAULT '',
      alt_codes TEXT DEFAULT '',
      weight_value REAL NOT NULL DEFAULT 0,
      weight_unit TEXT NOT NULL DEFAULT 'kg',
      purchase_price REAL NOT NULL DEFAULT 0,
      retail_price REAL NOT NULL DEFAULT 0,
      wholesale_price REAL NOT NULL DEFAULT 0,
      stock_qty INTEGER NOT NULL DEFAULT 0,
      min_stock_alert INTEGER NOT NULL DEFAULT 5,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS stock_movements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      part_id INTEGER NOT NULL,
      movement_type TEXT NOT NULL CHECK(movement_type IN ('restock', 'transfer', 'damage', 'return', 'sale', 'job_card')),
      qty_change INTEGER NOT NULL,
      from_location TEXT DEFAULT '',
      to_location TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (part_id) REFERENCES parts(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS job_cards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_number TEXT NOT NULL UNIQUE,
      customer_id INTEGER NOT NULL,
      vehicle_id INTEGER,
      complaint TEXT NOT NULL,
      vehicle_condition TEXT DEFAULT '',
      work_types TEXT DEFAULT 'Mechanical',
      assigned_mechanic_id INTEGER,
      assigned_mechanic_name TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'waiting' CHECK(status IN ('waiting', 'in_progress', 'completed', 'delivered')),
      labor_charges REAL NOT NULL DEFAULT 0,
      parts_total REAL NOT NULL DEFAULT 0,
      grand_total REAL NOT NULL DEFAULT 0,
      invoice_id INTEGER,
      created_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS job_card_parts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_card_id INTEGER NOT NULL,
      part_id INTEGER NOT NULL,
      part_code TEXT NOT NULL,
      part_name TEXT NOT NULL,
      qty INTEGER NOT NULL,
      unit_price REAL NOT NULL,
      line_total REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (job_card_id) REFERENCES job_cards(id) ON DELETE CASCADE,
      FOREIGN KEY (part_id) REFERENCES parts(id)
    )`,
    `CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_number TEXT NOT NULL UNIQUE,
      invoice_type TEXT NOT NULL CHECK(invoice_type IN ('counter_sale', 'service_bill')),
      job_card_id INTEGER,
      customer_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_phone TEXT DEFAULT '',
      customer_type TEXT DEFAULT 'walk_in',
      subtotal REAL NOT NULL DEFAULT 0,
      discount_amount REAL NOT NULL DEFAULT 0,
      tax_amount REAL NOT NULL DEFAULT 0,
      grand_total REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      due_amount REAL NOT NULL DEFAULT 0,
      payment_method TEXT NOT NULL DEFAULT 'cash',
      notes TEXT DEFAULT '',
      created_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS invoice_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL,
      item_type TEXT NOT NULL CHECK(item_type IN ('part', 'labor')),
      part_id INTEGER,
      description TEXT NOT NULL,
      qty INTEGER NOT NULL DEFAULT 1,
      unit_price REAL NOT NULL DEFAULT 0,
      line_total REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS credit_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      credit_note_number TEXT NOT NULL UNIQUE,
      invoice_id INTEGER NOT NULL,
      part_id INTEGER,
      part_name TEXT NOT NULL,
      qty INTEGER NOT NULL DEFAULT 1,
      refund_amount REAL NOT NULL DEFAULT 0,
      reason TEXT DEFAULT '',
      created_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      company TEXT DEFAULT '',
      phone TEXT NOT NULL,
      address TEXT DEFAULT '',
      balance REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS supplier_ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplier_id INTEGER NOT NULL,
      entry_type TEXT NOT NULL CHECK(entry_type IN ('bill', 'payment')),
      amount REAL NOT NULL,
      payment_method TEXT DEFAULT 'cash',
      description TEXT NOT NULL,
      created_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS purchase_bills (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bill_number TEXT NOT NULL UNIQUE,
      supplier_id INTEGER NOT NULL,
      supplier_name TEXT NOT NULL,
      total_weight_kg REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0,
      due_amount REAL NOT NULL DEFAULT 0,
      notes TEXT DEFAULT '',
      created_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS purchase_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      purchase_bill_id INTEGER NOT NULL,
      part_id INTEGER NOT NULL,
      part_code TEXT NOT NULL,
      part_name TEXT NOT NULL,
      qty INTEGER NOT NULL,
      weight_value REAL NOT NULL DEFAULT 0,
      weight_unit TEXT NOT NULL DEFAULT 'kg',
      unit_cost REAL NOT NULL,
      line_total REAL NOT NULL,
      FOREIGN KEY (purchase_bill_id) REFERENCES purchase_bills(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS part_price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      part_id INTEGER NOT NULL,
      part_code TEXT NOT NULL,
      part_name TEXT NOT NULL,
      old_purchase_price REAL NOT NULL DEFAULT 0,
      new_purchase_price REAL NOT NULL DEFAULT 0,
      old_retail_price REAL NOT NULL DEFAULT 0,
      new_retail_price REAL NOT NULL DEFAULT 0,
      changed_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      expense_date TEXT NOT NULL,
      payment_method TEXT DEFAULT 'cash',
      created_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS staff_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT NOT NULL,
      phone TEXT DEFAULT '',
      role_title TEXT NOT NULL DEFAULT 'Mechanic',
      base_salary REAL NOT NULL DEFAULT 0,
      commission_percent REAL NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS staff_attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER NOT NULL,
      attendance_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('present', 'absent', 'half_day', 'leave')),
      notes TEXT DEFAULT '',
      marked_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(staff_id, attendance_date),
      FOREIGN KEY (staff_id) REFERENCES staff_profiles(id) ON DELETE CASCADE
    )`,
    `CREATE TABLE IF NOT EXISTS service_reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER,
      vehicle_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      plate_number TEXT DEFAULT '',
      service_type TEXT NOT NULL,
      due_date TEXT NOT NULL,
      due_mileage INTEGER DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'sent', 'completed')),
      notes TEXT DEFAULT '',
      created_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS job_card_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_card_id INTEGER NOT NULL,
      photo_type TEXT NOT NULL CHECK(photo_type IN ('before', 'after')),
      image_data TEXT NOT NULL,
      caption TEXT DEFAULT '',
      uploaded_by TEXT DEFAULT 'system',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (job_card_id) REFERENCES job_cards(id) ON DELETE CASCADE
    )`,
  ];

  await client.batch(statements, 'write');

  // Safe column migrations for existing Turso/SQLite tables
  const alterStatements = [
    "ALTER TABLE parts ADD COLUMN weight_value REAL NOT NULL DEFAULT 0",
    "ALTER TABLE parts ADD COLUMN weight_unit TEXT NOT NULL DEFAULT 'kg'",
    "ALTER TABLE parts ADD COLUMN alt_codes TEXT DEFAULT ''",
    "ALTER TABLE purchase_bills ADD COLUMN total_weight_kg REAL NOT NULL DEFAULT 0",
    "ALTER TABLE purchase_items ADD COLUMN weight_value REAL NOT NULL DEFAULT 0",
    "ALTER TABLE purchase_items ADD COLUMN weight_unit TEXT NOT NULL DEFAULT 'kg'",
  ];
  for (const sql of alterStatements) {
    try {
      await client.execute(sql);
    } catch {
      // Column already exists
    }
  }

  // Check seed counts in a single batch round-trip
  const [uRes, tRes, pRes, cRes, sRes, stRes] = await client.batch(
    [
      'SELECT COUNT(*) AS cnt FROM users',
      'SELECT COUNT(*) AS cnt FROM testimonials',
      'SELECT COUNT(*) AS cnt FROM parts',
      'SELECT COUNT(*) AS cnt FROM customers',
      'SELECT COUNT(*) AS cnt FROM suppliers',
      'SELECT COUNT(*) AS cnt FROM staff_profiles',
    ],
    'read'
  );

  // Seed default users
  if (Number(uRes.rows[0]?.cnt ?? 0) === 0) {
    await execute(
      'INSERT INTO users (username, full_name, role, password_hash) VALUES (?, ?, ?, ?)',
      ['owner', 'Workshop Owner', 'owner', hashPassword('owner123')]
    );
    await execute(
      'INSERT INTO users (username, full_name, role, password_hash) VALUES (?, ?, ?, ?)',
      ['cashier', 'Front Desk Cashier', 'cashier', hashPassword('cashier123')]
    );
    await execute(
      'INSERT INTO users (username, full_name, role, password_hash) VALUES (?, ?, ?, ?)',
      ['mechanic', 'Senior Mechanic', 'mechanic', hashPassword('mechanic123')]
    );
  }

  // Seed testimonials
  if (Number(tRes.rows[0]?.cnt ?? 0) === 0) {
    const seeds = [
      ['Usman Tariq', 'BMW 530i (G30)', 'ISTA+ Diagnostics & Cooling Overhaul', 5, 'Other workshops wanted to replace half my engine. HyperTune traced the coolant leak with a pressure test, fixed the housing cleanly, and coded out my warning lights.', '2 weeks ago'],
      ['Hamza Qureshi', 'Haval H6 HEV', 'Full Body 10-Mil Gloss PPF', 5, 'Zero visible seams and super clean edges around the badges. Their Sector O-9 studio is genuinely dust-free and professional.', '1 month ago'],
      ['Dr. Ayesha Mahmood', 'Toyota Prius 1.8', 'Hybrid Battery & AC Service', 5, 'Transparent pricing in PKR before starting work. They cleaned my hybrid fan, balanced two weak cells, and my AC is freezing cold again.', '1 month ago'],
      ['Saadullah Khan', 'Range Rover Sport', 'Air Suspension & Ceramic Coating', 5, 'Finally a workshop in Islamabad that understands JLR Pathfinder diagnostics without guesswork. Highly recommended.', '2 months ago'],
    ];
    for (const s of seeds) {
      await execute(
        'INSERT INTO testimonials (name, vehicle, service, rating, quote, date_label) VALUES (?, ?, ?, ?, ?, ?)',
        s
      );
    }
  }

  // Seed sample parts if empty
  if (Number(pRes.rows[0]?.cnt ?? 0) === 0) {
    const partSeeds = [
      ['HT-OIL-5W30', 'Liqui Moly Leichtlauf 5W-30 (4L)', 'Liqui Moly', 'BMW / Mercedes / Toyota / Honda', 'Rack 1 - Bin A - Shelf 1', 10500, 13500, 12200, 18, 5],
      ['HT-FLT-TOY01', 'Toyota Genuine Oil Filter 90915-YZZE1', 'Toyota OEM', 'Corolla / Prius / Yaris / Aqua', 'Rack 2 - Bin B - Shelf 2', 1450, 2200, 1850, 32, 8],
      ['HT-BRK-CIVX', 'Ceramic Front Brake Pad Set', 'Akebono', 'Honda Civic X / XI / RS', 'Rack 3 - Bin C - Shelf 1', 8200, 12500, 10800, 4, 5],
      ['HT-SPK-IRID', 'Denso Iridium Power Spark Plugs (Set of 4)', 'Denso', 'Toyota / Honda / Suzuki / Kia', 'Rack 2 - Bin A - Shelf 3', 6800, 9500, 8400, 14, 4],
      ['HT-AIR-HAV6', 'Haval H6 / Jolion Engine Air Filter', 'GWM OEM', 'Haval H6 1.5T / HEV', 'Rack 4 - Bin B - Shelf 2', 2800, 4200, 3600, 3, 5],
    ];
    for (const p of partSeeds) {
      await execute(
        `INSERT INTO parts (code, name, brand, compatible_vehicle, rack_location, purchase_price, retail_price, wholesale_price, stock_qty, min_stock_alert)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        p
      );
    }
  }

  // Seed sample customers & vehicles if empty
  if (Number(cRes.rows[0]?.cnt ?? 0) === 0) {
    const c1 = await execute(
      'INSERT INTO customers (type, name, phone, address, balance) VALUES (?, ?, ?, ?, ?)',
      ['retail', 'Bilal Ahmed', '+923001122334', 'Sector F-10, Islamabad', 4500]
    );
    if (c1.lastInsertRowid) {
      await execute(
        `INSERT INTO vehicles (customer_id, plate_number, brand, model, year, chassis_no, color, mileage)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [c1.lastInsertRowid, 'ICT-AB-412', 'Honda', 'Civic RS Turbo', '2023', 'JHMFC1680PX001234', 'Meteoroid Grey', 34500]
      );
      await execute(
        `INSERT INTO ledger_entries (customer_id, entry_type, amount, payment_method, description, created_by)
         VALUES (?, 'debit', 4500, 'udhaar', 'Balance from previous brake inspection', 'owner')`,
        [c1.lastInsertRowid]
      );
    }

    const c2 = await execute(
      'INSERT INTO customers (type, name, phone, address, balance) VALUES (?, ?, ?, ?, ?)',
      ['shopkeeper', 'Al-Madina Auto Parts (Dukaan-dar)', '+923335566778', 'Chah Sultan, Rawalpindi', 0]
    );
    if (c2.lastInsertRowid) {
      await execute(
        `INSERT INTO vehicles (customer_id, plate_number, brand, model, year, chassis_no, color, mileage)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [c2.lastInsertRowid, 'RWP-882', 'Toyota', 'Corolla Altis Grande', '2021', 'NZE170-7098123', 'Super White', 62000]
      );
    }
  }

  // Seed sample supplier if empty
  if (Number(sRes.rows[0]?.cnt ?? 0) === 0) {
    await execute(
      'INSERT INTO suppliers (name, company, phone, address, balance) VALUES (?, ?, ?, ?, ?)',
      ['Tariq Mahmood', 'AutoZone Wholesale Distributors', '+923215554433', 'Mithu Khan Road, Rawalpindi', 0]
    );
  }

  // Seed sample staff profiles if empty
  if (Number(stRes.rows[0]?.cnt ?? 0) === 0) {
    const mechUser = await queryOne("SELECT id FROM users WHERE username = 'mechanic'");
    const cashUser = await queryOne("SELECT id FROM users WHERE username = 'cashier'");
    await execute(
      'INSERT INTO staff_profiles (user_id, name, phone, role_title, base_salary, commission_percent) VALUES (?, ?, ?, ?, ?, ?)',
      [mechUser?.id ?? null, 'Senior Mechanic', '+923009988776', 'Lead Mechanical & Diagnostics', 45000, 10]
    );
    await execute(
      'INSERT INTO staff_profiles (user_id, name, phone, role_title, base_salary, commission_percent) VALUES (?, ?, ?, ?, ?, ?)',
      [cashUser?.id ?? null, 'Front Desk Cashier', '+923014455667', 'Cashier & Billing', 35000, 0]
    );
    await execute(
      'INSERT INTO staff_profiles (user_id, name, phone, role_title, base_salary, commission_percent) VALUES (?, ?, ?, ?, ?, ?)',
      [null, 'Ustad Kamran', '+923338877665', 'Denting & Painting Specialist', 40000, 12]
    );
  }
}
