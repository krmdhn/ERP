# Setup PostgreSQL untuk ERP Backend

## 1. Install PostgreSQL

Download installer: https://www.postgresql.org/download/windows/

Selama instalasi:
- Catat password untuk user `postgres`
- Port: 5432 (default)
- Stack Builder: tidak perlu

## 2. Buat Database

Buka pgAdmin atau psql, jalankan:
```sql
CREATE DATABASE erp_warehouse;
```

Atau via psql command line:
```bash
psql -U postgres -c "CREATE DATABASE erp_warehouse;"
```

## 3. Update .env

```
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=erp_warehouse
DB_USERNAME=postgres
DB_PASSWORD=password_anda
```

## 4. Jalankan Migration + Seeder

```bash
php artisan migrate --force
php artisan db:seed --force
```

Output yang diharapkan:
```
Running migrations... DONE (11 migration files)
Seeding database...
  RolesAndPermissionsSeeder ... DONE
  AdminUserSeeder ... DONE
  CompanySettingsSeeder ... DONE
```

## 5. Verifikasi

```bash
php artisan migrate:status
```

Semua migration harus berstatus "Ran".

## 6. Jalankan Server

```bash
php artisan serve
```

Backend aktif di `http://localhost:8000`.

## 7. Test Login

```bash
curl -c cookies.txt -X POST http://localhost:8000/sanctum/csrf-cookie
curl -b cookies.txt -c cookies.txt -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@erp-gudang.local","password":"Admin@1234!"}'
```

Respons sukses:
```json
{
  "data": {
    "id": 1,
    "name": "Super Admin",
    "email": "admin@erp-gudang.local",
    "role": "super_admin",
    "permissions": [...],
    "status": "active"
  }
}
```

## 8. Hubungkan ke Frontend

Edit `c:\xampp5.6\htdocs\erp\.env`:
```
VITE_API_BASE_URL=http://localhost:8000
VITE_USE_MOCK=false
```

Jalankan frontend:
```bash
cd c:\xampp5.6\htdocs\erp
npm run dev
```

Frontend aktif di `http://localhost:5173`.
