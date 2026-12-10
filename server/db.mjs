import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.VERCEL
  ? path.join('/tmp', 'hypertune.db')
  : path.join(__dirname, 'hypertune.db');

export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS appointments (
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
  );

  CREATE TABLE IF NOT EXISTS inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS testimonials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    vehicle TEXT NOT NULL,
    service TEXT NOT NULL,
    rating INTEGER NOT NULL DEFAULT 5,
    quote TEXT NOT NULL,
    date_label TEXT NOT NULL DEFAULT 'Just now',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

const existingCount = db.prepare('SELECT COUNT(*) AS cnt FROM testimonials').get();
if (existingCount && existingCount.cnt === 0) {
  const insert = db.prepare(`
    INSERT INTO testimonials (name, vehicle, service, rating, quote, date_label)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insert.run(
    'Usman Tariq',
    'BMW 530i (G30)',
    'ISTA+ Diagnostics & Cooling Overhaul',
    5,
    'Other workshops wanted to replace half my engine. HyperTune traced the coolant leak with a pressure test, fixed the housing cleanly, and coded out my warning lights.',
    '2 weeks ago'
  );
  insert.run(
    'Hamza Qureshi',
    'Haval H6 HEV',
    'Full Body 10-Mil Gloss PPF',
    5,
    'Zero visible seams and super clean edges around the badges. Their Sector O-9 studio is genuinely dust-free and professional.',
    '1 month ago'
  );
  insert.run(
    'Dr. Ayesha Mahmood',
    'Toyota Prius 1.8',
    'Hybrid Battery & AC Service',
    5,
    'Transparent pricing in PKR before starting work. They cleaned my hybrid fan, balanced two weak cells, and my AC is freezing cold again.',
    '1 month ago'
  );
  insert.run(
    'Saadullah Khan',
    'Range Rover Sport',
    'Air Suspension & Ceramic Coating',
    5,
    'Finally a workshop in Islamabad that understands JLR Pathfinder diagnostics without guesswork. Highly recommended.',
    '2 months ago'
  );
}
