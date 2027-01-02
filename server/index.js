import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { pool } from './db.js';
import 'dotenv/config';
import {
  adminLoginHandler,
  adminPasswordStepHandler,
  loginLimiter,
  requireAdmin,
} from './auth.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);

const defaultOrigins = [
  'https://praja-jagruti-react.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000',
];

const envOrigins = (
  process.env.CLIENT_ORIGIN ||
  process.env.ALLOWED_ORIGIN ||
  ''
)
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

const corsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);
    const cleanOrigin = origin.trim().replace(/\/+$/, '');
    if (allowedOrigins.includes(cleanOrigin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));
app.use(express.json({ limit: '500mb' }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
app.use('/uploads', express.static(UPLOADS_DIR));

// Auth routes (2-step Password -> TOTP + JWT via ./auth.js)
app.post('/api/auth/login/password', loginLimiter, adminPasswordStepHandler);
app.post('/api/admin/login/password', loginLimiter, adminPasswordStepHandler);
app.post('/api/auth/login', loginLimiter, adminLoginHandler);
app.post('/api/admin/login', loginLimiter, adminLoginHandler);

// Latest News table init
async function ensureLatestNewsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS latest_news (
      id VARCHAR(64) PRIMARY KEY,
      category VARCHAR(80) NOT NULL,
      title VARCHAR(300) NOT NULL,
      summary TEXT NOT NULL,
      content_json LONGTEXT NOT NULL,
      image LONGTEXT,
      date_label VARCHAR(80) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

// Public: Sabhi ताज्या बातम्या
app.get('/api/latest-news', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, category, title, summary, content_json, image, date_label
       FROM latest_news
       ORDER BY created_at DESC`
    );
    const items = rows.map((r) => {
      let content = [];
      try {
        content = JSON.parse(r.content_json || '[]');
      } catch {
        content = [r.summary];
      }
      return {
        id: r.id,
        category: r.category,
        title: r.title,
        summary: r.summary,
        content,
        image: r.image || '',
        date: r.date_label,
      };
    });
    return res.json(items);
  } catch (err) {
    console.error('GET /api/latest-news error:', err);
    return res.status(500).json({ ok: false, error: 'Failed to load latest news' });
  }
});

// Admin Protected: Nayi news post karo
app.post('/api/latest-news', requireAdmin, async (req, res) => {
  try {
    const { id, category, title, summary, content, image, date } = req.body || {};
    if (!title?.trim() || !summary?.trim()) {
      return res.status(400).json({ ok: false, error: 'Title and summary are required.' });
    }

    const newsId = id || `live-${Date.now()}`;
    const cleanCategory = (category || 'राष्ट्रीय').trim();
    const contentArr = Array.isArray(content) && content.length ? content : [summary.trim()];
    const dateLabel =
      date ||
      new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

    await pool.query(
      `INSERT INTO latest_news (id, category, title, summary, content_json, image, date_label)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        newsId,
        cleanCategory,
        title.trim(),
        summary.trim(),
        JSON.stringify(contentArr),
        image || '',
        dateLabel,
      ]
    );

    return res.status(201).json({
      id: newsId,
      category: cleanCategory,
      title: title.trim(),
      summary: summary.trim(),
      content: contentArr,
      image: image || '',
      date: dateLabel,
    });
  } catch (err) {
    console.error('POST /api/latest-news error:', err);
    return res.status(500).json({ ok: false, error: 'Failed to save latest news' });
  }
});

// Admin Protected: News delete karo
app.delete('/api/latest-news/:id', requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM latest_news WHERE id = ?', [req.params.id]);
    return res.json({ ok: true, id: req.params.id });
  } catch (err) {
    console.error('DELETE /api/latest-news error:', err);
    return res.status(500).json({ ok: false, error: 'Failed to delete latest news' });
  }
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

    const baseUrl = (
      process.env.PUBLIC_BASE_URL ||
      process.env.RENDER_EXTERNAL_URL ||
      `${req.protocol}://${req.get('host')}`
    ).replace(/\/+$/, '');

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
        dataUrl: `${baseUrl}/uploads/${safeDoc}/${fileName}`,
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

ensureLatestNewsTable()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`TiDB API running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize latest_news table:', err);
    process.exit(1);
  });