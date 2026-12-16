# Checklist Demo & Pembagian Sisa Tugas UAP Cloud Computing

## 1. Pembagian Tugas yang Sudah & Belum Selesai

### Sudah Dikerjakan
- [x] Frontend NoteKu (`src/index.html`, `src/assets/css/style.css`, `src/assets/js/app.js`)
- [x] Backend Express & PostgreSQL (`server.js`, `package.json`, auto-seed DB, endpoint `/api/health`, `/api/state`, `/api/notes`)
- [x] `Dockerfile` (`node:20-alpine`)
- [x] `compose.yaml` (service `web` + `db`, volume `pgdata`, network `noteku-network`, healthcheck `web` & `db`)
- [x] `.gitignore`, `.dockerignore`, `.env.example`
- [x] `README.md` (tinggal isi Nama lengkap & NPM anggota di tabel Identitas Kelompok)
- [x] Diagram Arsitektur Docker (`docs/arsitektur-docker.png`)
- [x] PPT Presentasi UAP (`docs/PPT_UAP_NoteKu.pptx`) — tinggal isi Nama & NPM + tempel screenshot demo
- [x] `docs/checklist-demo.md`

### Sisa Tugas Sebelum Demo
1. **Isi Identitas Kelompok di `README.md` & Slide 1 `docs/PPT_UAP_NoteKu.pptx`**
   - Lengkapi Nama Lengkap dan NPM masing-masing anggota kelompok.
2. **Pengujian & Screenshot di Laptop yang Terpasang Docker (`docs/screenshots/`)**
   - `01-docker-build.png` — output `docker compose build`
   - `02-compose-up.png` — output `docker compose up -d`
   - `03-docker-ps.png` — output `docker compose ps` (status `healthy`)
   - `04-web-browser.png` — aplikasi berjalan di `http://localhost:8080`
   - `05-tabel-notes.png` — isi tabel `notes` di PostgreSQL (`SELECT id, title, pinned FROM notes;`)
   - Tempelkan screenshot tersebut ke slide Demo pada `docs/PPT_UAP_NoteKu.pptx`.
3. **Pendataan Kelompok**
   - Isi Nama, NPM, dan tema aplikasi di Google Sheets Daftar Kelompok UAP.

---

## 2. Langkah Cepat Menjalankan di Laptop (Siap Demo)

```bash
# 1. Salin .env.example menjadi .env (Windows PowerShell)
Copy-Item .env.example .env

# 2. Build image dan jalankan container
docker compose up -d --build

# 3. Pastikan kedua container healthy
docker compose ps

# 4. Cek healthcheck API
# Buka di browser: http://localhost:8080/api/health
# Buka aplikasi:    http://localhost:8080
```

---

## 3. Perintah Wajib Hafal untuk Tanya Jawab Asisten

| Kebutuhan | Perintah |
|-----------|----------|
| Cek container aktif | `docker ps` atau `docker compose ps` |
| Cek log container | `docker compose logs -f web` / `docker compose logs -f db` |
| Masuk ke shell container web | `docker exec -it noteku-web sh` |
| Masuk ke database PostgreSQL | `docker exec -it noteku-db psql -U noteku -d noteku` |
| Cek isi tabel `notes` | `SELECT id, title, pinned, archived, trashed FROM notes;` |
| Cek daftar image & ukuran | `docker images` |
| Stop container (data aman) | `docker compose down` |
| Stop & hapus volume DB | `docker compose down -v` |
