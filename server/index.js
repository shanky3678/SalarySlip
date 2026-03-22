const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const swaggerUi = require('swagger-ui-express');

const app = express();
const PORT = 4890;

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(path.join(dataDir, 'payslip.db'));
const openApiRaw = fs.readFileSync(path.join(__dirname, 'openapi.json'), 'utf8');
const openApiClean = openApiRaw.charCodeAt(0) === 0xfeff ? openApiRaw.slice(1) : openApiRaw;
const openApiSpec = JSON.parse(openApiClean);

db.exec(`
  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id TEXT UNIQUE,
    name TEXT,
    details_json TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS payslips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_id TEXT,
    month TEXT,
    company_json TEXT,
    employee_json TEXT,
    earnings_json TEXT,
    deductions_json TEXT,
    totals_json TEXT,
    logo_data_url TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`);

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:4890'],
  methods: ['GET', 'POST'],
}));
app.use(express.json({ limit: '5mb' }));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

app.get('/openapi.json', (_req, res) => {
  res.json(openApiSpec);
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/employees', (_req, res) => {
  const rows = db
    .prepare('SELECT id, employee_id, name, details_json, updated_at FROM employees ORDER BY updated_at DESC')
    .all();
  const data = rows.map((row) => ({
    id: row.id,
    employeeId: row.employee_id,
    name: row.name,
    details: row.details_json ? JSON.parse(row.details_json) : null,
    updatedAt: row.updated_at,
  }));
  res.json(data);
});

app.post('/api/employees', (req, res) => {
  const { employeeId, name, details } = req.body || {};
  if (!employeeId || !name) {
    res.status(400).json({ error: 'Employee ID and name are required.' });
    return;
  }

  const detailsJson = details ? JSON.stringify(details) : null;
  const existing = db.prepare('SELECT id FROM employees WHERE employee_id = ?').get(employeeId);
  if (existing) {
    db.prepare("UPDATE employees SET name = ?, details_json = ?, updated_at = datetime('now') WHERE employee_id = ?")
      .run(name, detailsJson, employeeId);
  } else {
    db.prepare('INSERT INTO employees (employee_id, name, details_json) VALUES (?, ?, ?)')
      .run(employeeId, name, detailsJson);
  }

  res.json({ ok: true });
});

app.get('/api/payslips', (req, res) => {
  const { employeeId } = req.query;
  const rows = employeeId
    ? db
      .prepare('SELECT id, employee_id, month, totals_json, created_at FROM payslips WHERE employee_id = ? ORDER BY created_at DESC')
      .all(employeeId)
    : db
      .prepare('SELECT id, employee_id, month, totals_json, created_at FROM payslips ORDER BY created_at DESC LIMIT 50')
      .all();

  const data = rows.map((row) => ({
    id: row.id,
    employeeId: row.employee_id,
    month: row.month,
    totals: row.totals_json ? JSON.parse(row.totals_json) : null,
    createdAt: row.created_at,
  }));
  res.json(data);
});

app.get('/api/payslips/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM payslips WHERE id = ?').get(req.params.id);
  if (!row) {
    res.status(404).json({ error: 'Payslip not found.' });
    return;
  }

  res.json({
    id: row.id,
    employeeId: row.employee_id,
    month: row.month,
    company: row.company_json ? JSON.parse(row.company_json) : null,
    employee: row.employee_json ? JSON.parse(row.employee_json) : null,
    earnings: row.earnings_json ? JSON.parse(row.earnings_json) : null,
    deductions: row.deductions_json ? JSON.parse(row.deductions_json) : null,
    totals: row.totals_json ? JSON.parse(row.totals_json) : null,
    logoDataUrl: row.logo_data_url,
    createdAt: row.created_at,
  });
});

app.post('/api/payslips', (req, res) => {
  const {
    employeeId,
    month,
    company,
    employee,
    earnings,
    deductions,
    totals,
    logoDataUrl,
  } = req.body || {};

  if (!employeeId || !employee?.name || !month) {
    res.status(400).json({ error: 'Employee ID, name, and month are required.' });
    return;
  }

  db.prepare(`
    INSERT INTO payslips (employee_id, month, company_json, employee_json, earnings_json, deductions_json, totals_json, logo_data_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    employeeId,
    month,
    JSON.stringify(company || null),
    JSON.stringify(employee || null),
    JSON.stringify(earnings || []),
    JSON.stringify(deductions || []),
    JSON.stringify(totals || null),
    logoDataUrl || null,
  );

  const employeeDetails = {
    employee,
    lastCompany: company,
  };

  const detailsJson = JSON.stringify(employeeDetails);
  const existing = db.prepare('SELECT id FROM employees WHERE employee_id = ?').get(employeeId);
  if (existing) {
    db.prepare("UPDATE employees SET name = ?, details_json = ?, updated_at = datetime('now') WHERE employee_id = ?")
      .run(employee.name, detailsJson, employeeId);
  } else {
    db.prepare('INSERT INTO employees (employee_id, name, details_json) VALUES (?, ?, ?)')
      .run(employeeId, employee.name, detailsJson);
  }

  res.json({ ok: true });
});

const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/.*/, (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
