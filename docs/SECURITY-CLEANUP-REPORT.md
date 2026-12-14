# SECURITY CLEANUP REPORT

**Task:** §5 Security Cleanup  
**Tanggal:** 2026-12-09  
**Status:** ✅ Semua item diperiksa

---

## 1. .gitignore

### Root `.gitignore`

```
frontend/.env
frontend/.env.local
backend/.env
backend/database/erp_warehouse.sqlite     ← DB operasional tidak masuk Git
backend/database/erp_warehouse.sqlite.bak-*  ← DITAMBAH: backup file
backend/database/testing.sqlite              ← DITAMBAH: test DB
```

### Backend `.gitignore`

```
.env
.env.backup
.env.production
/storage/*.key
```

### Frontend `.gitignore`

```
.env
.env.*
```

**Status:** ✅ Semua `.env` dan file database tidak masuk Git.

---

## 2. Environment Variables

### `backend/.env.example`

- Berisi `DB_CONNECTION=sqlite` (tidak lagi MySQL/PostgreSQL)
- Tidak berisi credential nyata — hanya placeholder kosong
- Variabel `ADMIN_EMAIL` / `ADMIN_PASSWORD` didokumentasikan sebagai override bootstrap
- Tidak ada `APP_KEY` yang terisi (harus di-generate per environment)

### `frontend/.env.example`

```
VITE_API_BASE_URL=
VITE_USE_MOCK=false
```

Tidak ada secret. Tidak ada credential Google API. ✅

### `frontend/.env` (aktual, tidak di-commit)

```
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_MOCK=false
```

Tidak ada secret. ✅

---

## 3. AdminUserSeeder

**Sebelum:**
```php
'password' => Hash::make('Admin@1234!'),  // hardcoded
```

**Sesudah:**
```php
$email    = env('ADMIN_EMAIL',    'admin@erp-gudang.local');  // override via .env
$password = env('ADMIN_PASSWORD', 'Admin@1234!');             // override via .env

// firstOrCreate: re-running seeder TIDAK reset password existing admin
User::firstOrCreate(['email' => $email], [...Hash::make($password)...]);
```

Tambahan:
- Warning CLI saat seeder dijalankan: "Change the password immediately after first login"
- Comment kode: "default credential is for DEVELOPMENT ONLY"

**Status:** ✅ Credential bisa di-override via env, bukan hardcoded production.

---

## 4. Database File

| File | Git? | Keterangan |
|---|---|---|
| `backend/database/erp_warehouse.sqlite` | ❌ tidak | Ter-ignore di `.gitignore` |
| `backend/database/erp_warehouse.sqlite.bak-*` | ❌ tidak | Ditambahkan ke `.gitignore` |
| `backend/database/testing.sqlite` | ❌ tidak | Ditambahkan ke `.gitignore` |

**Status:** ✅ Database operasional tidak masuk repository.

---

## 5. Credential di Frontend Build

Periksa: apakah ada credential yang bisa masuk ke bundle JS.

- `VITE_API_BASE_URL` — URL saja, bukan secret ✅
- `VITE_USE_MOCK` — boolean flag ✅
- Tidak ada Google API key, JWT secret, atau token di frontend ✅
- `AuthContext` menggunakan cookie Sanctum, bukan token yang di-expose ✅

---

## 6. APP_KEY

Backend `APP_KEY` **tidak diganti** sesuai instruksi:
> "Jangan mengganti APP_KEY secara sembarangan pada environment aktif."

Nilai aktual `APP_KEY` tidak ditampilkan dalam dokumentasi ini. ✅

---

## 7. Dokumentasi Setup

`backend/README.md` tidak menampilkan credential production:
- Hanya menyebut default email untuk development
- Instruksi eksplisit: "Ganti password admin segera setelah pertama login"
- Tidak ada password di README

---

## Ringkasan

| Item | Status |
|---|---|
| `.env` tidak di-commit | ✅ |
| DB file tidak di-commit | ✅ |
| Credential tidak di frontend build | ✅ |
| AdminUserSeeder tidak hardcode production credential | ✅ |
| APP_KEY tidak diubah | ✅ |
| Dokumentasi tidak menampilkan secret | ✅ |
| Backup sqlite ter-ignore | ✅ (baru ditambah) |
