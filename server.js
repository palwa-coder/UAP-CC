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

const DEFAULT_PREFS = {
  theme: 'light',
  layout: 'grid',
  density: 'cozy',
  font: 'sans',
  size: 15,
  preview: false,
  sort: 'updated'
};

const DEFAULT_SAVED_VIEWS = [
  { id: 'v1', name: 'Tugas kuliah', view: 'all', query: '', tags: ['kuliah'], sort: 'updated', layout: 'grid' },
  { id: 'v2', name: 'Ide & inspirasi', view: 'all', query: '', tags: ['ide'], sort: 'created', layout: 'list' }
];

function getInitialNotes(nowMs = Date.now()) {
  const m = 60000;
  const h = 3600000;
  const d = 86400000;
  return [
    {
      id: 'seed-1',
      title: 'Checklist UAP Cloud Computing',
      body: 'Fokus penilaian ada di implementasi Docker, bukan tampilan aplikasi.\n\n- [x] Susun Dockerfile untuk image web\n- [x] Buat compose.yaml berisi service web dan db\n- [x] Uji docker compose up sampai container sehat\n- [ ] Rekam layar proses build dan run\n- [ ] Latihan tanya jawab antar anggota\n- [ ] Pastikan repo GitHub bisa diakses asisten\n\n## Pembagian tugas\n1. Dockerfile dan compose — anggota 1 dan 2\n2. Frontend catatan — anggota 3\n3. PPT dan demo — anggota 4 dan 5\n\n> Setiap anggota harus bisa menjelaskan alur build image sampai container berjalan.',
      tags: ['kuliah', 'docker'],
      color: 'green',
      pinned: true,
      archived: false,
      trashed: false,
      createdAt: nowMs - 3 * d,
      updatedAt: nowMs - 22 * m,
      order: 0
    },
    {
      id: 'seed-2',
      title: 'Notulen rapat kelompok',
      body: 'Rabu, 20.15 — ruang baca lantai 2.\n\n## Keputusan\n- Tema aplikasi: manajemen catatan online\n- Stack: HTML, CSS, JS di depan, Node.js (Express) di belakang\n- Database PostgreSQL menyimpan tabel notes dan app_state\n\n## Tindak lanjut\n- [x] Kirim draf Dockerfile sebelum Jumat\n- [x] Buat repo dan undang semua anggota\n- [ ] Susun PPT presentasi UAP\n\nCatatan: demo maksimal 10 menit, sisanya tanya jawab.',
      tags: ['kuliah', 'kerja'],
      color: 'default',
      pinned: false,
      archived: false,
      trashed: false,
      createdAt: nowMs - 2 * d,
      updatedAt: nowMs - 2 * h,
      order: 1
    },
    {
      id: 'seed-3',
      title: 'Perintah Docker yang sering dipakai',
      body: 'Ringkasan biar tidak bolak-balik cari di dokumentasi.\n\n```\ndocker compose build\ndocker compose up -d\ndocker compose ps\ndocker compose logs -f web\ndocker compose down -v\n```\n\n- `docker images` untuk melihat daftar image\n- `docker exec -it noteku-web sh` masuk ke container\n- Volume `pgdata` dipakai supaya data PostgreSQL tidak hilang saat container dihapus.',
      tags: ['docker', 'kuliah'],
      color: 'blue',
      pinned: true,
      archived: false,
      trashed: false,
      createdAt: nowMs - 6 * d,
      updatedAt: nowMs - 5 * h,
      order: 2
    },
    {
      id: 'seed-4',
      title: 'Ide fitur NoteKu',
      body: 'Yang masuk akal untuk versi pertama:\n\n- mode fokus menulis tanpa gangguan\n- checklist yang bisa dicentang langsung dari pratinjau\n- filter tag ganda dan tampilan tersimpan\n- ekspor satu catatan ke markdown\n\nYang ditunda dulu: kolaborasi realtime, lampiran gambar, dan sinkronisasi akun.',
      tags: ['ide'],
      color: 'violet',
      pinned: false,
      archived: false,
      trashed: false,
      createdAt: nowMs - 4 * d,
      updatedAt: nowMs - 9 * h,
      order: 3
    },
    {
      id: 'seed-5',
      title: 'Rencana liburan semester',
      body: 'Opsi yang masih dipertimbangkan:\n\n- Pantai Mutun, dua hari satu malam\n- Naik kereta ke Jogja, cari penginapan dekat Malioboro\n- Trekking singkat di sekitar Pesawaran\n\nSimpan dulu di arsip sampai UAP selesai.',
      tags: ['ide', 'pribadi'],
      color: 'blue',
      pinned: false,
      archived: true,
      trashed: false,
      createdAt: nowMs - 45 * d,
      updatedAt: nowMs - 16 * d,
      order: 4
    }
  ];
}

async function seedIfEmpty() {
  const stateCheck = await pool.query('SELECT 1 FROM app_state WHERE id = $1', ['default']);
  const countCheck = await pool.query('SELECT COUNT(*)::int AS total FROM notes');
  if (stateCheck.rows.length > 0 || countCheck.rows[0].total > 0) {
    return;
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      `INSERT INTO app_state (id, data, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (id) DO NOTHING`,
      ['default', JSON.stringify({ prefs: DEFAULT_PREFS, savedViews: DEFAULT_SAVED_VIEWS })]
    );

    const initialNotes = getInitialNotes();
    for (const n of initialNotes) {
      await client.query(
        `INSERT INTO notes (id, title, body, tags, color, pinned, archived, trashed, created_at, updated_at, sort_order)
         VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (id) DO NOTHING`,
        [n.id, n.title, n.body, JSON.stringify(n.tags), n.color, n.pinned, n.archived, n.trashed, n.createdAt, n.updatedAt, n.order]
      );
    }
    await client.query('COMMIT');
    console.log(`Seeded ${initialNotes.length} initial notes into PostgreSQL.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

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
      await seedIfEmpty();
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

app.get('/api/notes', async (req, res) => {
  try {
    const notesRes = await pool.query('SELECT * FROM notes ORDER BY sort_order ASC, updated_at DESC');
    let rows = notesRes.rows.map((r) => ({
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

    if (req.query.trashed !== undefined) {
      const flag = req.query.trashed === 'true' || req.query.trashed === '1';
      rows = rows.filter((n) => n.trashed === flag);
    }
    if (req.query.archived !== undefined) {
      const flag = req.query.archived === 'true' || req.query.archived === '1';
      rows = rows.filter((n) => n.archived === flag);
    }
    if (req.query.pinned !== undefined) {
      const flag = req.query.pinned === 'true' || req.query.pinned === '1';
      rows = rows.filter((n) => n.pinned === flag);
    }
    if (req.query.tag) {
      const tag = String(req.query.tag).toLowerCase();
      rows = rows.filter((n) => n.tags.some((t) => String(t).toLowerCase() === tag));
    }
    if (req.query.q) {
      const q = String(req.query.q).toLowerCase();
      rows = rows.filter((n) =>
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.tags.some((t) => String(t).toLowerCase().includes(q))
      );
    }

    res.json({ count: rows.length, notes: rows });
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
    const server = app.listen(PORT, () => {
      console.log(`NoteKu server running on http://localhost:${PORT}`);
    });

    const shutdown = () => {
      server.close(() => {
        pool.end().finally(() => process.exit(0));
      });
    };
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
