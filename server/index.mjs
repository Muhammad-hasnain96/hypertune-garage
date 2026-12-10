import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from './db.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json());

function generateRefId() {
  return `HT-${Math.floor(100000 + Math.random() * 900000)}`;
}

// Health check
app.get('/api/health', (_req, res) => {
  const appointments = db.prepare('SELECT COUNT(*) AS cnt FROM appointments').get().cnt;
  const inquiries = db.prepare('SELECT COUNT(*) AS cnt FROM inquiries').get().cnt;
  const testimonials = db.prepare('SELECT COUNT(*) AS cnt FROM testimonials').get().cnt;
  res.json({
    ok: true,
    database: 'sqlite',
    counts: { appointments, inquiries, testimonials },
  });
});

// Appointments CRUD
app.get('/api/appointments', (req, res) => {
  const { status } = req.query;
  const rows =
    status && status !== 'all'
      ? db
          .prepare('SELECT * FROM appointments WHERE status = ? ORDER BY id DESC')
          .all(String(status))
      : db.prepare('SELECT * FROM appointments ORDER BY id DESC').all();
  res.json(rows);
});

app.post('/api/appointments', (req, res) => {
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
  const checkStmt = db.prepare('SELECT id FROM appointments WHERE reference_id = ?');
  while (checkStmt.get(referenceId)) {
    referenceId = generateRefId();
  }

  const insert = db.prepare(`
    INSERT INTO appointments (
      reference_id, brand, model_variant, model_year, powertrain,
      service_slug, service_title, branch, preferred_date, time_slot,
      customer_name, customer_phone, notes, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `);

  const result = insert.run(
    referenceId,
    String(brand),
    String(modelVariant),
    String(modelYear || '2024'),
    String(powertrain || 'Petrol'),
    String(serviceSlug),
    String(serviceTitle),
    String(branch || 'Islamabad Flagship Hub (Sector O-9)'),
    String(preferredDate),
    String(timeSlot),
    String(customerName).trim(),
    String(customerPhone).trim(),
    String(notes).trim()
  );

  const created = db
    .prepare('SELECT * FROM appointments WHERE id = ?')
    .get(Number(result.lastInsertRowid));
  return res.status(201).json(created);
});

app.patch('/api/appointments/:id', (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  const allowed = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }
  const info = db.prepare('UPDATE appointments SET status = ? WHERE id = ?').run(status, id);
  if (info.changes === 0) return res.status(404).json({ error: 'Appointment not found.' });
  const updated = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id);
  return res.json(updated);
});

app.delete('/api/appointments/:id', (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM appointments WHERE id = ?').run(id);
  if (info.changes === 0) return res.status(404).json({ error: 'Appointment not found.' });
  return res.json({ deleted: true, id });
});

// Inquiries CRUD
app.get('/api/inquiries', (_req, res) => {
  const rows = db.prepare('SELECT * FROM inquiries ORDER BY id DESC').all();
  res.json(rows);
});

app.post('/api/inquiries', (req, res) => {
  const { name, phone, message } = req.body || {};
  if (!name || !phone || !message) {
    return res.status(400).json({ error: 'Name, phone, and message are required.' });
  }
  const result = db
    .prepare('INSERT INTO inquiries (name, phone, message, status) VALUES (?, ?, ?, ?)')
    .run(String(name).trim(), String(phone).trim(), String(message).trim(), 'new');
  const created = db
    .prepare('SELECT * FROM inquiries WHERE id = ?')
    .get(Number(result.lastInsertRowid));
  return res.status(201).json(created);
});

app.patch('/api/inquiries/:id', (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  const allowed = ['new', 'contacted', 'resolved'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid inquiry status.' });
  }
  const info = db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(status, id);
  if (info.changes === 0) return res.status(404).json({ error: 'Inquiry not found.' });
  const updated = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(id);
  return res.json(updated);
});

// Testimonials CRUD
app.get('/api/testimonials', (_req, res) => {
  const rows = db.prepare('SELECT * FROM testimonials ORDER BY id DESC').all();
  res.json(rows);
});

app.post('/api/testimonials', (req, res) => {
  const { name, vehicle, service, rating = 5, quote } = req.body || {};
  if (!name || !vehicle || !service || !quote) {
    return res.status(400).json({ error: 'All review fields are required.' });
  }
  const clampedRating = Math.min(5, Math.max(1, Number(rating) || 5));
  const result = db
    .prepare(
      'INSERT INTO testimonials (name, vehicle, service, rating, quote, date_label) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(
      String(name).trim(),
      String(vehicle).trim(),
      String(service).trim(),
      clampedRating,
      String(quote).trim(),
      'Just now'
    );
  const created = db
    .prepare('SELECT * FROM testimonials WHERE id = ?')
    .get(Number(result.lastInsertRowid));
  return res.status(201).json(created);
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
    console.log(`HyperTune API + SQLite running on http://localhost:${PORT}`);
  });
}

export default app;
