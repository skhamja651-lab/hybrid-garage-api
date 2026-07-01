// ================================================================
//  Hybrid Garage — Backend API Server
//  Node.js + Express + PostgreSQL (Neon.tech)
// ================================================================
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');

const app = express();
const PORT = process.env.PORT || 3000;

// ---- Database connection (Neon PostgreSQL) ----
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// ---- Google OAuth client ----
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// ---- Middleware ----
app.use(cors({ origin: '*', credentials: true }));
app.use(express.json());

// ---- JWT Auth middleware ----
const ALLOWED_EMAILS = (process.env.ALLOWED_EMAILS || '').split(',').map(e => e.trim());
const JWT_SECRET = process.env.JWT_SECRET || 'hybrid-garage-secret-2024';

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// ================================================================
//  AUTH ROUTES
// ================================================================

// Google Sign-In — verify Google token, return our JWT
app.post('/api/auth/google', async (req, res) => {
  try {
    const { idToken } = req.body;
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();
    const email = payload.email;

    if (!ALLOWED_EMAILS.includes(email)) {
      return res.status(403).json({ error: 'Email not authorized' });
    }

    const token = jwt.sign(
      { email, name: payload.name, picture: payload.picture },
      JWT_SECRET,
      { expiresIn: '30d' }
    );
    res.json({ token, user: { email, name: payload.name, picture: payload.picture } });
  } catch (err) {
    res.status(400).json({ error: 'Invalid Google token: ' + err.message });
  }
});

// ================================================================
//  GENERIC CRUD ROUTES
//  All collections use the same pattern — one table per collection
// ================================================================

const COLLECTIONS = ['customers', 'invoices', 'job_cards', 'estimates', 'inventory', 'car_entries', 'expenses'];

// GET all records in a collection
app.get('/api/:collection', authMiddleware, async (req, res) => {
  const { collection } = req.params;
  if (!COLLECTIONS.includes(collection)) return res.status(404).json({ error: 'Unknown collection' });
  try {
    const result = await pool.query(
      `SELECT * FROM ${collection} ORDER BY created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single record
app.get('/api/:collection/:id', authMiddleware, async (req, res) => {
  const { collection, id } = req.params;
  if (!COLLECTIONS.includes(collection)) return res.status(404).json({ error: 'Unknown collection' });
  try {
    const result = await pool.query(`SELECT * FROM ${collection} WHERE id = $1`, [id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create new record
app.post('/api/:collection', authMiddleware, async (req, res) => {
  const { collection } = req.params;
  if (!COLLECTIONS.includes(collection)) return res.status(404).json({ error: 'Unknown collection' });
  try {
    const data = { ...req.body };
    delete data.id; // Let DB generate ID
    const result = await pool.query(
      `INSERT INTO ${collection} (data, created_at, updated_at)
       VALUES ($1, NOW(), NOW())
       RETURNING *`,
      [JSON.stringify(data)]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update record
app.put('/api/:collection/:id', authMiddleware, async (req, res) => {
  const { collection, id } = req.params;
  if (!COLLECTIONS.includes(collection)) return res.status(404).json({ error: 'Unknown collection' });
  try {
    const result = await pool.query(
      `UPDATE ${collection} SET data = $1, updated_at = NOW() WHERE id = $2 RETURNING *`,
      [JSON.stringify(req.body), id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE record
app.delete('/api/:collection/:id', authMiddleware, async (req, res) => {
  const { collection, id } = req.params;
  if (!COLLECTIONS.includes(collection)) return res.status(404).json({ error: 'Unknown collection' });
  try {
    await pool.query(`DELETE FROM ${collection} WHERE id = $1`, [id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET next number for invoices/jobs/estimates
app.get('/api/next-number/:prefix/:collection', authMiddleware, async (req, res) => {
  const { prefix, collection } = req.params;
  if (!COLLECTIONS.includes(collection)) return res.status(404).json({ error: 'Unknown collection' });
  try {
    const result = await pool.query(`SELECT COUNT(*) FROM ${collection}`);
    const count = parseInt(result.rows[0].count) + 1;
    const number = `${prefix}-${String(count).padStart(4, '0')}`;
    res.json({ number });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---- Health check ----
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ---- Start server ----
app.listen(PORT, () => {
  console.log(`✅ Hybrid Garage API running on port ${PORT}`);
});
