# ERP Gudang — Backend

Laravel 10 REST API untuk Integrated Warehouse ERP.  
Pasangan dari frontend React + TypeScript di folder `../frontend`.

## Persyaratan

| Komponen | Versi minimum |
|---|---|
| PHP | 8.1 (8.3 disarankan — lock file dibuat dengan PHP 8.3) |
| SQLite | 3 (bawaan PHP `pdo_sqlite`) |
| Composer | 2 |

PHP extensions yang harus aktif: `pdo_sqlite`, `sqlite3`, `mbstring`, `openssl`, `zip`, `gd`, `fileinfo`, `curl`.

> **Database: SQLite.** Proyek ini menjalankan SQLite (`database/erp_warehouse.sqlite`).
> Catatan historis: sebelumnya dieksplorasi PostgreSQL (dokumen `SETUP_POSTGRESQL.md` sudah dihapus).
> Jika migrasi ke PostgreSQL diinginkan di masa depan, ubah `DB_CONNECTION=pgsql` dan aktifkan `pdo_pgsql` —
> tapi perhatikan query `LOWER(...) LIKE` sudah SQLite-compatible, dan `lockForUpdate` tidak dipakai lagi.

---

## Setup Development

### 1. Konfigurasi .env

```bash
cp .env.example .env
```

`.env` menggunakan SQLite:

```
DB_CONNECTION=sqlite
DB_DATABASE=database/erp_warehouse.sqlite
SESSION_DRIVER=cookie
SANCTUM_STATEFUL_DOMAINS=localhost:5173,localhost:3000,localhost
```

Jangan pernah commit file `.env`.

### 2. Install Dependencies

```bash
composer install
```

> Dev dependencies (PHPUnit) diperlukan untuk menjalankan test. Gunakan `--no-dev` hanya untuk deploy produksi.

### 3. Generate Key

```bash
php artisan key:generate
```

### 4. Jalankan Migration + Seeder

```bash
php artisan migrate --force
php artisan db:seed --force
```

Seeder membuat:
- 5 roles + 21 permissions
- 1 akun Super Admin: `admin@erp-gudang.local` / `Admin@1234!`
- 6 company settings placeholder

**Ganti password admin segera setelah pertama login.**

### 5. Jalankan Development Server

```bash
php artisan serve
```

Backend berjalan di `http://localhost:8000`.

---

## Testing

Test suite berjalan pada SQLite in-memory terisolasi (`DB_DATABASE=:memory:` di `phpunit.xml`).

```bash
vendor/bin/phpunit
# atau via PHP langsung:
php vendor/phpunit/phpunit/phpunit
```

Cakupan: auth, rate limiting, authorization per role, CRUD master data, inventory, purchase flow, sales flow, dashboard/report. Lihat `docs/BACKEND-TEST-REPORT.md`.

---

## Produksi

1. `composer install --no-dev --optimize-autoloader`
2. `php artisan config:cache && php artisan route:cache`
3. Pastikan `APP_ENV=production`, `APP_DEBUG=false`
4. Letakkan file SQLite di path aman di luar `public/` (default `database/` sudah aman)
5. Backup rutin file `.sqlite`

---

## Koneksi ke Frontend

Frontend React (folder `../frontend`) menggunakan `credentials: 'include'`.  
Backend harus diakses dari domain yang sama atau dikonfigurasi di CORS (`config/cors.php` sudah diset `supports_credentials: true` untuk `localhost:5173`).

`.env` frontend:
```
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_MOCK=false
```

`.env` backend:
```
SANCTUM_STATEFUL_DOMAINS=localhost:5173,localhost:3000,localhost
SESSION_DOMAIN=localhost
```

Urutan request pertama (Sanctum SPA):
1. `GET /api/sanctum/csrf-cookie` (sekali per sesi)
2. `POST /api/auth/login`
3. Semua request berikutnya sudah authenticated via cookie
4. Saat page refresh, frontend memanggil `GET /api/auth/me` untuk rehydrate sesi

---

## Keamanan

- **Authorization**: setiap endpoint diproteksi permission (`can:...` middleware) — lihat `docs/AUTHORIZATION-MATRIX.md`
- **Login rate limiting**: 10 percobaan per menit per kombinasi IP+email (HTTP 429 dengan `Retry-After`)
- **Session**: cookie Sanctum SPA, tidak ada token di localStorage
