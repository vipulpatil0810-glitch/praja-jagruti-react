import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { pool } from './db.js';
import 'dotenv/config';

const app = express();
const PORT = Number(process.env.PORT || 4000);

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const JWT_SECRET = process.env.JWT_SECRET;
const ADMIN_TOKEN_TTL = process.env.ADMIN_TOKEN_TTL || '12h';

const allowedOrigins = (process.env.ALLOWED_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
  })
);
app.use(express.json({ limit: '500mb' }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOADS_DIR));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many login attempts. Try again in 15 minutes.' },
});

function requireAdmin(req, res, next) {
  if (!JWT_SECRET) {
    return res.status(500).json({ ok: false, error: 'JWT_SECRET is not configured' });
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    return res.status(401).json({ ok: false, error: 'Missing admin token' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.role !== 'admin') {
      return res.status(403).json({ ok: false, error: 'Forbidden' });
    }
    req.admin = payload;
    return next();
  } catch {
    return res.status(401).json({ ok: false, error: 'Invalid or expired admin token' });
  }
}

app.post('/api/admin/login', loginLimiter, (req, res) => {
  const { password } = req.body || {};

  if (!ADMIN_PASSWORD || !JWT_SECRET) {
    return res.status(500).json({ ok: false, error: 'Server auth is not configured' });
  }

  if (!password || password !== ADMIN_PASSWORD) {
    return res.status(401).json({ ok: false, error: 'Invalid admin password' });
  }

  const token = jwt.sign({ role: 'admin' }, JWT_SECRET, {
    expiresIn: ADMIN_TOKEN_TTL,
  });

  return res.json({ ok: true, token, expiresIn: ADMIN_TOKEN_TTL });
});

app.post('/api/upload-pages', requireAdmin, async (req, res) => {
  try {
    const { docId = 'edition', pages = [] } = req.body || {};
    if (!Array.isArray(pages) || pages.length === 0) {
      return res.status(400).json({ ok: false, error: 'No pages provided' });
    }

    const safeDoc = String(docId).replace(/[^a-zA-Z0-9_-]/g, '_');
    const folder = path.join(UPLOADS_DIR, safeDoc);
    fs.mkdirSync(folder, { recursive: true });

    const savedPages = pages.map((page, idx) => {
      const dataUrl = page?.dataUrl || '';
      const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i);

      if (!match) {
        return {
          title: page?.title || `पान ${idx + 1}`,
          dataUrl: page?.imageUrl || dataUrl,
          hotspots: page?.hotspots || [],
        };
      }

      const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
      const fileName = `page-${idx + 1}-${Date.now()}.${ext}`;
      const filePath = path.join(folder, fileName);

      fs.writeFileSync(filePath, Buffer.from(match[2], 'base64'));

      return {
        title: page?.title || `पान ${idx + 1}`,
        dataUrl: `http://localhost:${PORT}/uploads/${safeDoc}/${fileName}`,
        hotspots: page?.hotspots || [],
      };
    });

    res.json({ ok: true, pages: savedPages });
  } catch (err) {
    console.error('POST /api/upload-pages error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'tidb' });
  } catch (err) {
    console.error('GET /api/health error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/editions', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT doc_id AS id, edition_id AS editionId, publish_date AS publishDate, page_count AS pageCount, pages_json AS pages FROM epaper_editions ORDER BY updated_at DESC'
    );
    res.json(rows);
  } catch (err) {
    console.error('GET /api/editions error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/editions/:docId', requireAdmin, async (req, res) => {
  try {
    const { docId } = req.params;
    const body = req.body || {};

    const [docDate, docEdition] = String(docId).split('::');
    const editionId = body.editionId ?? body.edition_id ?? docEdition ?? 'national';
    const publishDate = body.publishDate ?? body.publish_date ?? docDate ?? '2026-12-18';

    let pages = body.pages ?? body.pages_json ?? [];
    if (typeof pages === 'string') {
      try {
        pages = JSON.parse(pages);
      } catch {
        pages = [];
      }
    }
    if (!Array.isArray(pages)) {
      pages = [];
    }

    const pageCount = pages.length;

    await pool.query(
      `INSERT INTO epaper_editions (doc_id, edition_id, publish_date, page_count, pages_json)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         edition_id = VALUES(edition_id),
         publish_date = VALUES(publish_date),
         page_count = VALUES(page_count),
         pages_json = VALUES(pages_json)`,
      [docId, editionId, publishDate, pageCount, JSON.stringify(pages)]
    );

    res.json({ ok: true, docId, pageCount });
  } catch (err) {
    console.error('PUT /api/editions error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/ticker', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, sort_order, payload_json FROM ticker_news ORDER BY sort_order ASC, updated_at DESC'
    );
    const items = rows.map((row) => {
      if (typeof row.payload_json === 'string') {
        try {
          return JSON.parse(row.payload_json);
        } catch {
          return { id: row.id };
        }
      }
      return row.payload_json ?? { id: row.id };
    });
    res.json(items);
  } catch (err) {
    console.error('GET /api/ticker error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/ticker/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const payload = req.body || {};
    const sortOrder = Number(payload.order ?? payload.sort_order ?? 0);

    await pool.query(
      `INSERT INTO ticker_news (id, sort_order, payload_json)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         sort_order = VALUES(sort_order),
         payload_json = VALUES(payload_json)`,
      [id, sortOrder, JSON.stringify({ ...payload, id })]
    );

    res.json({ ok: true, id });
  } catch (err) {
    console.error('PUT /api/ticker error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.delete('/api/ticker/:id', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM ticker_news WHERE id = ?', [id]);
    res.json({ ok: true, id });
  } catch (err) {
    console.error('DELETE /api/ticker error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/settings/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const [rows] = await pool.query(
      'SELECT setting_key, value_json FROM site_settings WHERE setting_key = ? LIMIT 1',
      [key]
    );
    if (!rows.length) {
      return res.json({ key, value: null });
    }
    const raw = rows[0].value_json;
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    res.json({ key, value });
  } catch (err) {
    console.error('GET /api/settings error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.put('/api/settings/:key', requireAdmin, async (req, res) => {
  try {
    const { key } = req.params;
    const value = req.body?.value ?? null;

    await pool.query(
      `INSERT INTO site_settings (setting_key, value_json)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE
         value_json = VALUES(value_json)`,
      [key, JSON.stringify(value)]
    );

    res.json({ ok: true, key });
  } catch (err) {
    console.error('PUT /api/settings error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`TiDB API running on http://localhost:${PORT}`);
});