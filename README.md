# NoteKu — Manajemen Catatan Online

Aplikasi web manajemen catatan online berbasis HTML, CSS, JavaScript, **Node.js (Express)**, dan **PostgreSQL**, yang dikemas dan dijalankan menggunakan **Docker Compose**.

## Arsitektur
- **web** (`Dockerfile`, `server.js`): Server Express (`node:20-alpine`) yang menyajikan frontend (`src/`) dan REST API (`/api/state`, `/api/health`).
- **db** (`postgres:16-alpine`): Database PostgreSQL dengan volume persisten `pgdata`.

## Prasyarat
- [Docker](https://www.docker.com/get-started/) & Docker Compose sudah terinstal dan berjalan.

## Cara Menjalankan dengan Docker Compose
1. Build dan jalankan seluruh service (`web` + `db`):
   ```bash
   docker compose up -d --build
   ```
2. Buka browser dan akses:
   `http://localhost:8080`
3. Cek status kesehatan database:
   `http://localhost:8080/api/health`
4. Untuk menghentikan container:
   ```bash
   docker compose down
   ```
   *(Tambahkan `-v` jika ingin menghapus volume database `pgdata`)*
