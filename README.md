# NoteKu — Manajemen Catatan Online

Aplikasi web manajemen catatan online berbasis HTML, CSS, dan JavaScript yang dikemas menggunakan Docker (`nginx:alpine`).

## Prasyarat
- [Docker](https://www.docker.com/get-started/) sudah terinstal dan berjalan.

## Cara Menjalankan dengan Docker

### Opsi 1: Menggunakan Docker CLI
1. Build Docker image:
   ```bash
   docker build -t noteku-web .
   ```
2. Jalankan container:
   ```bash
   docker run -d -p 8080:80 --name noteku-web noteku-web
   ```
3. Buka browser dan akses:
   `http://localhost:8080`

4. Untuk menghentikan dan menghapus container:
   ```bash
   docker stop noteku-web
   docker rm noteku-web
   ```

### Opsi 2: Menggunakan Docker Compose
1. Jalankan service:
   ```bash
   docker compose up -d --build
   ```
2. Buka browser dan akses:
   `http://localhost:8080`

3. Untuk menghentikan:
   ```bash
   docker compose down
   ```
