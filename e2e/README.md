# E2E Tests — Integrated Warehouse ERP

Browser tests menggunakan Playwright (Chromium).

## Prerequisites

1. Backend di-serve di port 8001 menggunakan e2e.sqlite
2. Frontend dev server di port 5173
3. Node.js 18+

## Cara Menjalankan

### 1. Setup E2E Database (sekali / tiap kali perlu reset)

```powershell
# Dari folder backend:
# a. Copy .env.e2e ke .env sementara
Copy-Item backend\.env.e2e backend\.env.e2e.active

# b. Jalankan setup dengan PHP 8.3
$php83 = "C:\Users\Acer\AppData\Local\Microsoft\WinGet\Packages\PHP.PHP.8.3_Microsoft.Winget.Source_8wekyb3d8bbwe\php.exe"
& $php83 backend\artisan migrate:fresh --env=e2e --force
& $php83 backend\artisan db:seed --class=RolesAndPermissionsSeeder --env=e2e --force
& $php83 backend\artisan db:seed --class=E2EUserSeeder --env=e2e --force
& $php83 backend\artisan db:seed --class=E2EMasterDataSeeder --env=e2e --force
```

### 2. Start Backend (port 8001, E2E database)

```powershell
# Terminal 1 — Backend
$php83 = "C:\Users\Acer\AppData\Local\Microsoft\WinGet\Packages\PHP.PHP.8.3_Microsoft.Winget.Source_8wekyb3d8bbwe\php.exe"
& $php83 backend\artisan serve --port=8001 --env=e2e
```

### 3. Start Frontend

```powershell
# Terminal 2 — Frontend
cd frontend
npm run dev   # starts at http://localhost:5173
```

### 4. Run Tests

```powershell
# Terminal 3 — Tests
cd e2e
npm test                    # all tests
npm run test:auth           # auth only
npm run test:purchase       # purchase E2E
npm run test:sales          # sales E2E
npm run test:headed         # visible browser
```

## Test Users (E2E DB only)

| Email | Password | Role |
|---|---|---|
| superadmin@e2e.test | E2eTest@123 | super_admin |
| admingudang@e2e.test | E2eTest@123 | admin_gudang |
| staffgudang@e2e.test | E2eTest@123 | staff_gudang |
| staffsales@e2e.test | E2eTest@123 | staff_penjualan |
| management@e2e.test | E2eTest@123 | management |

## Key E2E Product

| Field | Value |
|---|---|
| SKU | E2E-AMN-001 |
| Conversion pcs/lusin | 12 |
| Conversion pcs/dus | 48 |
| Sale price/pcs | Rp 3.000 |
| Sale price/lusin | Rp 34.000 |
| Sale price/dus | Rp 130.000 |
