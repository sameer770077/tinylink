const express = require('express');
const bodyParser = require('body-parser');
const pool = require('./db');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));
app.set('view engine', 'ejs');

// Routes
app.get('/', async (req, res) => {
  const result = await pool.query('SELECT * FROM links ORDER BY created_at DESC');
  res.render('dashboard', { links: result.rows, search: req.query.search || '' });
});

app.get('/code/:code', async (req, res) => {
  const { code } = req.params;
  const result = await pool.query('SELECT * FROM links WHERE code = $1', [code]);
  if (result.rows.length === 0) {
    return res.status(404).render('404');
  }
  res.render('stats', { link: result.rows[0] });
});

app.get('/:code', async (req, res) => {
  const { code } = req.params;
  const result = await pool.query('SELECT * FROM links WHERE code = $1', [code]);
  if (result.rows.length === 0) {
    return res.status(404).render('404');
  }
  const link = result.rows[0];
  await pool.query('UPDATE links SET clicks = clicks + 1, last_clicked = NOW() WHERE code = $1', [code]);
  res.redirect(302, link.url);
});

app.get('/healthz', (req, res) => {
  res.status(200).json({ ok: true, version: '1.0' });
});

// API Routes
app.get('/api/links', async (req, res) => {
  const result = await pool.query('SELECT * FROM links ORDER BY created_at DESC');
  res.json(result.rows);
});

app.post('/api/links', async (req, res) => {
  const { url, customCode } = req.body;
  if (!url || !/^https?:\/\/.+/.test(url)) {
    return res.status(400).json({ error: 'Invalid URL' });
  }
  let code = customCode;
  if (!code) {
    code = Math.random().toString(36).substring(2, 10).toUpperCase();
  }
  if (!/^[A-Za-z0-9]{6,8}$/.test(code)) {
    return res.status(400).json({ error: 'Invalid code' });
  }
  try {
    await pool.query('INSERT INTO links (code, url) VALUES ($1, $2)', [code, url]);
    res.status(201).json({ code, url });
  } catch (err) {
    if (err.code === '23505') {
      res.status(409).json({ error: 'Code already exists' });
    } else {
      res.status(500).json({ error: 'Server error' });
    }
  }
});

app.get('/api/links/:code', async (req, res) => {
  const { code } = req.params;
  const result = await pool.query('SELECT * FROM links WHERE code = $1', [code]);
  if (result.rows.length === 0) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.json(result.rows[0]);
});

app.delete('/api/links/:code', async (req, res) => {
  const { code } = req.params;
  await pool.query('DELETE FROM links WHERE code = $1', [code]);
  res.status(204).end();
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
