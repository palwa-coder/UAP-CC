# NoteKu — Manajemen Catatan Online (UAP Cloud Computing)

Aplikasi web manajemen catatan online (**NoteKu**) berbasis HTML, CSS, JavaScript, **Node.js (Express)**, dan **PostgreSQL**, yang dikemas dan dijalankan menggunakan **Docker & Docker Compose** untuk memenuhi Tugas UAP Praktikum Cloud Computing — Universitas Lampung.

---

## Identitas Kelompok

| No | Nama / GitHub | NPM | Peran / Tugas |
|----|---------------|-----|---------------|
| 1  | *(Isi Nama Lengkap)* — `@palwa-coder` | *(Isi NPM)* | Frontend & UI/UX (`src/`) |
| 2  | *(Isi Nama Lengkap)* — `@RDSaputraaa` | *(Isi NPM)* | Dockerfile, Backend Express & PostgreSQL (`Dockerfile`, `server.js`, `compose.yaml`) |
| 3  | *(Isi Nama Lengkap)* — `@fahmifarizi` | *(Isi NPM)* | Konfigurasi Environment, Healthcheck, Network, & Dokumentasi (`.env.example`, `.gitignore`, `README.md`) |
| 4  | *(Isi Nama Lengkap)* — `@msultanchaniago` | *(Isi NPM)* | Penyempurnaan API/DB Seed, Diagram Arsitektur, & PPT Presentasi (`server.js`, `docs/`) |
| 5  | *(Isi Nama Lengkap Anggota 5 — hapus baris jika 4 orang)* | *(Isi NPM)* | Pengujian Demo & Pengambilan Screenshot (`docs/screenshots/`) |

---

## Deskripsi Aplikasi

**NoteKu** adalah sistem informasi manajemen catatan online berbasis web yang ringan dan responsif. Pengguna dapat membuat, mencari, menyaring berdasarkan tag/warna, menyematkan (*pin*), mengarsipkan, membuang ke sampah, serta mengekspor/mengimpor catatan dalam format Markdown/JSON. Data catatan disinkronkan antara browser dan database **PostgreSQL** melalui REST API Express.

### Arsitektur Container
- **`web`** (`Dockerfile`, `server.js`, base `node:20-alpine`): Server Express yang menyajikan frontend statis (`src/`) dan endpoint REST API (`/api/health`, `/api/state`, `/api/notes`).
- **`db`** (`postgres:16-alpine`): Database PostgreSQL dengan named volume persisten `pgdata` serta healthcheck `pg_isready`.
- **Network** (`noteku-network`): Bridge network khusus untuk komunikasi internal antar container `web` dan `db`.

---

## Prasyarat

Pastikan perangkat lunak berikut sudah terpasang dan berjalan:
- [Docker Desktop](https://www.docker.com/get-started/) (atau Docker Engine)
- Docker Compose (`docker compose`)
- [Git](https://git-scm.com/)

---

## Panduan Menjalankan Aplikasi (Step-by-Step)

1. **Clone repository**
   ```bash
   git clone https://github.com/palwa-coder/UAP-CC.git
   cd UAP-CC
   ```

2. **Salin file environment**
   ```bash
   cp .env.example .env
   ```
   *(Di Windows PowerShell: `Copy-Item .env.example .env`. Jika dilewati, `compose.yaml` tetap memiliki nilai default untuk keperluan demo.)*

3. **Build Docker image**
   ```bash
   docker compose build
   ```

4. **Jalankan seluruh container di background**
   ```bash
   docker compose up -d
   ```

5. **Verifikasi status container & healthcheck**
   ```bash
   docker compose ps
   ```
   Pastikan service `noteku-web` dan `noteku-db` berstatus `Up (healthy)`.

6. **Akses aplikasi di browser**
   - Aplikasi NoteKu: `http://localhost:8080` *(sesuai `APP_PORT` di `.env`)*
   - Cek endpoint healthcheck: `http://localhost:8080/api/health`
   - Cek daftar catatan JSON: `http://localhost:8080/api/notes`

7. **Menghentikan dan menghapus container (beserta volume)**
   ```bash
   # Hentikan container (data database tetap tersimpan di volume pgdata)
   docker compose down

   # Hentikan container sekaligus hapus volume database
   docker compose down -v
   ```

---

## Perintah Docker yang Sering Dipakai Saat Demo

```bash
# Melihat container yang sedang berjalan
docker ps

# Melihat log container web atau db
docker compose logs -f web
docker compose logs -f db

# Masuk ke shell container web / db
docker exec -it noteku-web sh
docker exec -it noteku-db psql -U noteku -d noteku

# Melihat daftar image dan ukuran
docker images
```

---

## Struktur Folder

```text
UAP-CC/
├── .dockerignore        # Daftar file yang dikecualikan saat docker build
├── .env.example         # Template environment variable untuk Docker Compose
├── .gitignore           # Daftar file sensitif/lokal yang tidak di-commit ke Git
├── compose.yaml         # Konfigurasi multi-container (web + db + volume + network)
├── Dockerfile           # Resep build image container web (Node.js 20 Alpine)
├── package.json         # Manifest dependensi Node.js (express, pg)
├── server.js            # Backend Express & koneksi PostgreSQL (/api/state, /api/notes, /api/health)
├── README.md            # Dokumentasi utama repository
├── src/                 # Source code frontend (HTML, CSS, JS)
│   ├── index.html
│   └── assets/
│       ├── css/style.css
│       └── js/app.js
└── docs/                # Dokumentasi presentasi, diagram arsitektur, & checklist demo
    ├── PPT_UAP_NoteKu.pptx
    ├── arsitektur-docker.png
    └── checklist-demo.md
```

---

## Keterangan Demo / Kredensial

- **Autentikasi Aplikasi**: NoteKu langsung dapat digunakan tanpa halaman login agar proses demonstrasi berjalan cepat.
- **Database PostgreSQL** (default demo di `.env.example`):
  - Database: `noteku`
  - User: `noteku`
  - Password: `noteku123`
