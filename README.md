# ERP Gudang Terintegrasi

Monorepo: frontend React + backend Laravel untuk Integrated Warehouse ERP.

```
erp-warehouse/
├── backend/    — Laravel 10 REST API (SQLite)
└── frontend/   — React + TypeScript + Vite
```

---

## Cara Menjalankan

### 1. Backend

```bash
cd backend

# Install dependencies (pertama kali)
composer install --no-dev

# Generate key (pertama kali)
php artisan key:generate

# Buat SQLite database (pertama kali)
# File sudah ada di database/erp_warehouse.sqlite

# Jalankan migration + seeder (pertama kali)
php artisan migrate --force
php artisan db:seed --force

# Jalankan server
php artisan serve
# Backend aktif di http://localhost:8000
```

Akun default setelah seeder:
- Email: `admin@erp-gudang.local`
- Password: `Admin@1234!`
- **Ganti password segera setelah login pertama.**

### 2. Frontend

```bash
cd frontend

# Install dependencies (pertama kali)
npm install

# Jalankan dev server
npm run dev
# Frontend aktif di http://localhost:5173
```

---

## Konfigurasi

### backend/.env — penting

| Key | Keterangan |
|---|---|
| `DB_CONNECTION` | `sqlite` |
| `DB_DATABASE` | `database/erp_warehouse.sqlite` |
| `SANCTUM_STATEFUL_DOMAINS` | Domain frontend (localhost:5173) |
| `COMPANY_NAME` | Nama perusahaan untuk faktur (PRD 13.2) |
| `COMPANY_ADDRESS` | Alamat perusahaan |
| `INVOICE_NUMBER_PREFIX` | Prefix nomor faktur (default: INV) |
| `INVOICE_TAX_ENABLED` | Pajak aktif (default: false) |

Setelah mengubah COMPANY_* di `.env`, jalankan:
```bash
php artisan db:seed --class=CompanySettingsSeeder --force
```

### frontend/.env

| Key | Keterangan |
|---|---|
| `VITE_API_BASE_URL` | URL backend (http://localhost:8000) |
| `VITE_USE_MOCK` | `false` = gunakan API nyata, `true` = data demo |

---

## Struktur Database (SQLite)

28 tabel:
- `users`, `roles`, `permissions` (Spatie Permission)
- `categories`, `units`, `suppliers`, `customers`
- `products`, `product_units`, `product_prices`
- `stock_balances`, `stock_movements`, `stock_adjustments`
- `purchase_orders`, `purchase_order_items`
- `sales_orders`, `sales_order_items`, `invoices`
- `company_settings`, `google_sheets_sync_logs`

---

## Status Fitur

| Fitur | Status |
|---|---|
| Auth (login/logout) | ✅ |
| Dashboard | ✅ |
| Master Data (Produk, Kategori, Satuan, Supplier, Pelanggan) | ✅ |
| Inventory (Stok, Kartu Stok, Penyesuaian) | ✅ |
| Pembelian (DRAFT→POST→RECEIVE→COMPLETED) | ✅ |
| Penjualan (DRAFT→POST + stok otomatis) | ✅ |
| Faktur (auto-generate saat posting) | ✅ |
| Laporan Stok/Pembelian/Penjualan | ✅ |
| Nilai Persediaan | ⏸️ Menunggu keputusan metode costing (PRD 13.1) |
| Export Excel | ⏸️ API PENDING |
| Google Sheets Sync | ⏸️ Konfigurasi credential dibutuhkan |
| Real-time (WebSocket) | ⏸️ Ditunda setelah core stabil |
