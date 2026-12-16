const express = require('express');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  host: process.env.PGHOST || 'db',
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || 'noteku',
  password: process.env.PGPASSWORD || 'noteku123',
  database: process.env.PGDATABASE || 'noteku'
});

app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'src')));

async function initDb(retries = 10, delayMs = 2000) {
  for (let i = 0; i < retries; i++) {
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS app_state (
          id TEXT PRIMARY KEY,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
        CREATE TABLE IF NOT EXISTS notes (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL DEFAULT '',
          body TEXT NOT NULL DEFAULT '',
          tags JSONB NOT NULL DEFAULT '[]',
          color TEXT NOT NULL DEFAULT 'default',
          pinned BOOLEAN NOT NULL DEFAULT FALSE,
          archived BOOLEAN NOT NULL DEFAULT FALSE,
          trashed BOOLEAN NOT NULL DEFAULT FALSE,
          created_at BIGINT NOT NULL,
          updated_at BIGINT NOT NULL,
          sort_order INTEGER NOT NULL DEFAULT 0
        );
      `);
      console.log('PostgreSQL connected and tables ready.');
      return;
    } catch (err) {
      console.log(`Waiting for PostgreSQL (${i + 1}/${retries}): ${err.message}`);
      await new Promise((res) => setTimeout(res, delayMs));
    }
  }
  throw new Error('Could not connect to PostgreSQL');
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'postgres' });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

app.get('/api/state', async (_req, res) => {
  try {
    const stateRes = await pool.query('SELECT data FROM app_state WHERE id = $1', ['default']);
    const notesRes = await pool.query('SELECT * FROM notes ORDER BY sort_order ASC, updated_at DESC');

    if (stateRes.rows.length === 0 && notesRes.rows.length === 0) {
      return res.json(null);
    }

    const meta = stateRes.rows[0]?.data || {};
    const notes = notesRes.rows.map((r) => ({
      id: r.id,
      title: r.title,
      body: r.body,
      tags: Array.isArray(r.tags) ? r.tags : [],
      color: r.color,
      pinned: r.pinned,
      archived: r.archived,
      trashed: r.trashed,
      createdAt: Number(r.created_at),
      updatedAt: Number(r.updated_at),
      order: r.sort_order
    }));

    res.json({
      notes: notes.length ? notes : (meta.notes || []),
      prefs: meta.prefs || {},
      savedViews: meta.savedViews || []
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/state', async (req, res) => {
  const client = await pool.connect();
  try {
    const { notes = [], prefs = {}, savedViews = [] } = req.body || {};
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO app_state (id, data, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (id)
       DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
      ['default', JSON.stringify({ prefs, savedViews })]
    );

    const ids = notes.map((n) => n.id);
    if (ids.length > 0) {
      await client.query('DELETE FROM notes WHERE NOT (id = ANY($1::text[]))', [ids]);
    } else {
      await client.query('DELETE FROM notes');
    }

    for (let i = 0; i < notes.length; i++) {
      const n = notes[i];
      await client.query(
        `INSERT INTO notes (id, title, body, tags, color, pinned, archived, trashed, created_at, updated_at, sort_order)
         VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title,
           body = EXCLUDED.body,
           tags = EXCLUDED.tags,
           color = EXCLUDED.color,
           pinned = EXCLUDED.pinned,
           archived = EXCLUDED.archived,
           trashed = EXCLUDED.trashed,
           created_at = EXCLUDED.created_at,
           updated_at = EXCLUDED.updated_at,
           sort_order = EXCLUDED.sort_order`,
        [
          n.id,
          n.title || '',
          n.body || '',
          JSON.stringify(Array.isArray(n.tags) ? n.tags : []),
          n.color || 'default',
          !!n.pinned,
          !!n.archived,
          !!n.trashed,
          Number(n.createdAt) || Date.now(),
          Number(n.updatedAt) || Date.now(),
          typeof n.order === 'number' ? n.order : i
        ]
      );
    }

    await client.query('COMMIT');
    res.json({ ok: true });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`NoteKu server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
