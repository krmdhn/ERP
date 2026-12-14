# PROJECT AUDIT — Integrated Warehouse ERP

**Audit Date:** 2025-01  
**Auditor:** Kiro AI  
**Basis:** Source code inspection (tidak berdasarkan klaim README)

---

## 1. Struktur Monorepo

```
erp-warehouse/
├── backend/          ← Laravel 10 (PHP 8.1)
├── frontend/         ← React 19 + TypeScript + Vite 8
├── docs/             ← Dokumentasi (baru dibuat audit ini)
└── README.md
```

> **Catatan:** Backend README dan `.env.example` masih menyebut PostgreSQL, namun `backend/.env` aktif menggunakan `DB_CONNECTION=sqlite` dengan file `database/erp_warehouse.sqlite`. Ada konflik dokumentasi yang harus dibenahi.

---

## 2. Backend — Laravel 10

### 2.1 Database & Konfigurasi

| Item | Nilai |
|------|-------|
| DB aktif (`backend/.env`) | `sqlite` — `database/erp_warehouse.sqlite` |
| DB di `.env.example` | `mysql` (default Laravel skeleton) |
| DB di README | `pgsql` (PostgreSQL) |
| `SESSION_DRIVER` | `cookie` |
| `SANCTUM_STATEFUL_DOMAINS` | `localhost:5173,localhost:3000,localhost` |
| File SQLite | **Ada** (`database/erp_warehouse.sqlite`) |

### 2.2 Migrasi (11 file)

| File | Tabel yang dibuat |
|------|-------------------|
| `2014_10_12_000000` | `users` |
| `2014_10_12_100000` | `password_reset_tokens` |
| `2019_08_19_000000` | `failed_jobs` |
| `2019_12_14_000001` | `personal_access_tokens` |
| `2026_01_01_000001` | `categories`, `units`, `suppliers`, `customers` |
| `2026_01_01_000002` | `products`, `product_units`, `product_prices` |
| `2026_01_01_000003` | `stock_balances`, `stock_movements`, `stock_adjustments` |
| `2026_01_01_000004` | `purchase_orders`, `purchase_order_items` |
| `2026_01_01_000005` | `sales_orders`, `sales_order_items`, `invoices` |
| `2026_01_01_000006` | `company_settings`, `google_sheets_sync_logs` |
| `2026_12_08_071558` | Tabel Spatie Permission (5 tabel RBAC) |

Semua migrasi menggunakan Blueprint Laravel — compatible dengan SQLite. Tidak ada tipe kolom PostgreSQL-spesifik (tidak ada `jsonb`, `uuid`, `tsvector`, dll).

### 2.3 Eloquent Models (18 model)

| Model | Fitur | Relasi |
|-------|-------|--------|
| `User` | `HasApiTokens`, `HasRoles`, SoftDelete: tidak | PO, SO, Adjustments |
| `Product` | SoftDeletes | Category, BaseUnit, ProductUnits, ProductPrices, StockBalance |
| `Category` | — | Products |
| `Unit` | — | ProductUnits, ProductPrices |
| `Supplier` | — | PurchaseOrders |
| `Customer` | — | SalesOrders |
| `ProductUnit` | — | Product, Unit |
| `ProductPrice` | — | Product, Unit |
| `PurchaseOrder` | SoftDeletes | Supplier, User(created_by), Items |
| `PurchaseOrderItem` | — | PO, Product, Unit |
| `SalesOrder` | SoftDeletes | Customer, User(created_by), Items, Invoice |
| `SalesOrderItem` | — | SO, Product, Unit |
| `Invoice` | — | SalesOrder |
| `StockBalance` | `timestamps=false` | Product |
| `StockMovement` | `timestamps=false` | Product, Unit, User |
| `StockAdjustment` | — | Product, User×2 |
| `CompanySetting` | — | — |
| `GoogleSheetsSyncLog` | — | — |

**Temuan:** `StockBalance` memiliki `$casts = ['updated_at' => 'datetime']` tapi `$timestamps = false`. Cast ini tidak akan berfungsi dengan Eloquent karena Eloquent tidak akan secara otomatis cast kolom non-timestamp. Fungsional, tapi berpotensi membingungkan.

### 2.4 API Controllers (15 controller)

| Controller | Methods | Validasi |
|------------|---------|----------|
| `AuthController` | login, me, logout | Ya |
| `DashboardController` | summary, recentTransactions, lowStock | Tidak (params opsional) |
| `CategoryController` | index, store, update | Ya |
| `UnitController` | index, store, update | Ya |
| `SupplierController` | index, store, update | Ya |
| `CustomerController` | index, store, update | Ya |
| `ProductController` | index, show, store, update, setStatus | Ya (lengkap) |
| `StockController` | index | Tidak (filter opsional) |
| `MovementController` | index | Tidak (filter opsional) |
| `AdjustmentController` | index, store, approve, reject | Ya |
| `PurchaseOrderController` | index, show, store, post, receive, cancel | Ya |
| `SalesOrderController` | index, show, store, post, cancel, invoice | Ya |
| `ReportController` | stock, purchases, sales, valuation | Tidak (filter opsional) |
| `GoogleSheetsController` | status, syncNow, retry | Ya (syncNow) |
| `UserController` | index, updateRole, updateStatus | Ya |

**Endpoint tidak ada (dari routes yang terdaftar):**
- `DELETE /categories/{id}` — tidak ada
- `DELETE /units/{id}` — tidak ada
- `DELETE /suppliers/{id}` — tidak ada
- `DELETE /customers/{id}` — tidak ada
- `DELETE /products/{id}` — tidak ada (soft delete tersedia via model tapi tidak di-expose)
- `GET /purchases/{id}/invoice` — tidak ada (hanya ada di sales)
- `PATCH /users/{user}/password` — tidak ada (self-service password change)
- `POST /auth/register` — tidak ada
- `GET /auth/refresh` — tidak ada (tidak perlu karena cookie-based)

### 2.5 Services (4 service)

| Service | Fungsi | Masalah |
|---------|--------|---------|
| `InventoryService` | Mutasi stok (increase/decrease/adjust) | `lockForUpdate()` di SQLite **TIDAK berfungsi** (SQLite tidak support row-level locking) |
| `NumberGeneratorService` | Generate nomor dokumen sequential | `lockForUpdate()` sama, tidak berfungsi di SQLite. `whereYear()` compatible |
| `PurchaseService` | Buat/post/receive/cancel PO, wrap DB transaction | OK |
| `SalesService` | Buat/post/cancel SO, buat Invoice otomatis | `cancel()` hanya bisa untuk DRAFT (tidak bisa cancel COMPLETED) |

### 2.6 Authentication

- Menggunakan **Laravel Sanctum SPA** (cookie-based session, bukan token)
- `SESSION_DRIVER=cookie` di `.env`
- CSRF cookie endpoint tersedia: `GET /sanctum/csrf-cookie`
- Login: `POST /auth/login` (session regenerate + user validation status check)
- Logout: `POST /auth/logout` (invalidate + regenerate token)
- `me`: `GET /auth/me` (read session user)
- **Tidak ada** `remember_me` / persistent login
- **Tidak ada** rate limiting pada login endpoint

### 2.7 RBAC (Spatie Laravel Permission)

- 5 role: `super_admin`, `admin_gudang`, `staff_gudang`, `staff_penjualan`, `management`
- 21 permission
- Seeder: `RolesAndPermissionsSeeder` + `AdminUserSeeder`
- **Masalah:** Controller tidak ada gate/middleware berbasis permission. Semua endpoint `auth:sanctum` memberi akses sama untuk semua role. Tidak ada `$this->authorize()` atau `Gate::check()` di controller manapun.

### 2.8 Kompabilitas SQLite

| Query | Kompatibel SQLite? |
|-------|-------------------|
| `ilike` (case-insensitive LIKE) | **TIDAK** — SQLite tidak kenal `ILIKE`. Hanya PostgreSQL. |
| `lockForUpdate()` | **TIDAK** — SQLite tidak support row-level locks |
| `whereYear()` | **YA** — Laravel translates ke `strftime('%Y', ...)` di SQLite |
| `useCurrent()` timestamp | **YA** |
| Enum kolom | **YA** — Dievaluasi sebagai string constraint Laravel-side |
| Foreign key constraints | **YA** — SQLite support jika `DB_FOREIGN_KEYS=true` |
| `decimal(15,4)` | **YA** |

**`ilike` ditemukan di 11 controller** (semua controller yang punya search/filter). Ini akan menyebabkan SQL error di SQLite production.

---

## 3. Frontend — React 19 + TypeScript

### 3.1 Struktur Direktori

```
frontend/src/
├── api/          ← apiRequest client (fetch-based, cookie)
├── components/   ← layout/, shared/, ui/
├── config/       ← env.ts, permissions.ts
├── features/     ← auth, dashboard, integrations, inventory,
│                    master, purchases, reports, sales, settings
├── hooks/        ← useDashboard, useInventory, useMaster,
│                    useTransactions, useReports, useUsers, useInvoice
├── lib/          ← formatters.ts
├── mocks/        ← db.ts, dashboard.ts, helpers.ts, users.ts
├── routes/       ← index.tsx
├── services/     ← 14 service files (dual adapter: mock + API)
├── test/         ← setup.ts
└── types/        ← TypeScript type definitions
```

### 3.2 Routing

| Path | Komponen | Permission Guard |
|------|----------|-----------------|
| `/login` | `LoginPage` | Publik |
| `/dashboard` | `DashboardPage` | `dashboard.view` |
| `/master/products` | `ProductsPage` (multi-tab) | `products.view` |
| `/inventory/stock` | `StockPage` | `inventory.view` |
| `/inventory/movements` | `MovementsPage` | `inventory.view` |
| `/inventory/adjustments` | `AdjustmentsPage` | `inventory.view` |
| `/purchases` | `PurchaseListPage` | `purchases.view` |
| `/purchases/new` | `PurchaseFormPage` | `purchases.manage` |
| `/purchases/:id` | `PurchaseDetailPage` | `purchases.view` |
| `/sales` | `SalesListPage` | `sales.view` |
| `/sales/new` | `SalesFormPage` | `sales.manage` |
| `/sales/:id` | `SalesDetailPage` | `sales.view` |
| `/reports/stock` | `StockReportPage` | `reports.view` |
| `/reports/purchases` | `PurchaseReportPage` | `reports.view` |
| `/reports/sales` | `SalesReportPage` | `reports.view` |
| `/reports/valuation` | `ValuationReportPage` | `reports.view` |
| `/settings/profile` | `ProfilePage` | `dashboard.view` |
| `/settings/users` | `UsersPage` | `users.manage` |

**Rute yang tidak ada di frontend tapi ada di navigasi atau kode:**
- Tidak ada rute `/integrations/google-sheets` — dihapus dari routing (komentar menyebut ini disengaja)

### 3.3 Services Layer (14 service)

Semua service menggunakan dual-adapter pattern:
- **Mock adapter**: in-memory data dari `src/mocks/db.ts`
- **API adapter**: memanggil Laravel backend via `apiRequest()`

| Service | Mock | API | Endpoint yang dipanggil |
|---------|------|-----|------------------------|
| `authService` | Ya | Ya | POST /auth/login, POST /auth/logout |
| `categoryService` | Ya | Ya | GET/POST/PUT /categories |
| `unitService` | Ya | Ya | GET/POST/PUT /units |
| `supplierService` | Ya | Ya | GET/POST/PUT /suppliers |
| `customerService` | Ya | Ya | GET/POST/PUT /customers |
| `productService` | Ya | Ya | GET/POST/PUT/PATCH /products |
| `inventoryService` | Ya | Ya | GET/POST /inventory/* |
| `purchaseService` | Ya | Ya | GET/POST /purchases/* |
| `salesService` | Ya | Ya | GET/POST /sales/* |
| `invoiceService` | Ya | Ya | GET /sales/:id/invoice |
| `reportService` | Ya | Ya | GET /reports/* |
| `dashboardService` | Ya | Ya | GET /dashboard/* |
| `userService` | Ya | Ya | GET/PATCH /users/* |
| `integrationService` | Stub (not configured) | Ya | GET/POST /integrations/* |

### 3.4 Kesesuaian Frontend ↔ Backend API

| Endpoint Backend | Dipanggil Frontend? | Cocok? |
|-----------------|--------------------|----|
| `GET /categories` | Ya (`categoryService`) | ✅ |
| `POST /categories` | Ya | ✅ |
| `PUT /categories/:id` | Ya | ✅ |
| `GET /units` | Ya (`unitService`) | ✅ |
| `POST /units` | Ya | ✅ |
| `PUT /units/:id` | Ya | ✅ |
| `GET /suppliers` | Ya | ✅ |
| `POST /suppliers` | Ya | ✅ |
| `PUT /suppliers/:id` | Ya | ✅ |
| `GET /customers` | Ya | ✅ |
| `POST /customers` | Ya | ✅ |
| `PUT /customers/:id` | Ya | ✅ |
| `GET /products` | Ya | ✅ |
| `GET /products/:id` | Ya | ✅ |
| `POST /products` | Ya | ✅ |
| `PUT /products/:id` | Ya | ✅ |
| `PATCH /products/:id/status` | Ya | ✅ |
| `GET /inventory/stock` | Ya | ✅ |
| `GET /inventory/movements` | Ya | ✅ |
| `GET /inventory/adjustments` | Ya | ✅ |
| `POST /inventory/adjustments` | Ya | ✅ |
| `POST /inventory/adjustments/:id/approve` | Ya | ✅ |
| `POST /inventory/adjustments/:id/reject` | Ya | ✅ |
| `GET /purchases` | Ya | ✅ |
| `GET /purchases/:id` | Ya | ✅ |
| `POST /purchases` | Ya | ✅ |
| `POST /purchases/:id/post` | Ya | ✅ |
| `POST /purchases/:id/receive` | Ya | ✅ |
| `POST /purchases/:id/cancel` | Ya | ✅ |
| `GET /sales` | Ya | ✅ |
| `GET /sales/:id` | Ya | ✅ |
| `POST /sales` | Ya | ✅ |
| `POST /sales/:id/post` | Ya | ✅ |
| `POST /sales/:id/cancel` | Ya | ✅ |
| `GET /sales/:id/invoice` | Ya | ✅ |
| `GET /dashboard/summary` | Ya | ✅ |
| `GET /dashboard/recent-transactions` | Ya | ✅ |
| `GET /dashboard/low-stock` | Ya | ✅ |
| `GET /reports/stock` | Ya | ✅ |
| `GET /reports/purchases` | Ya | ✅ |
| `GET /reports/sales` | Ya | ✅ |
| `GET /reports/valuation` | Ya | ✅ (backend return 503) |
| `GET /integrations/google-sheets/status` | Ya | ✅ |
| `POST /integrations/google-sheets/sync` | Ya | ✅ (backend abort 501) |
| `POST /integrations/google-sheets/retry/:id` | Ya | ✅ (backend abort 501) |
| `GET /users` | Ya | ✅ |
| `PATCH /users/:id/role` | Ya | ✅ |
| `PATCH /users/:id/status` | Ya | ✅ |
| `GET /auth/me` | Ya (AuthContext) | ✅ |
| `POST /auth/logout` | Ya | ✅ |

**Kesimpulan:** Semua 48 endpoint backend cocok dengan yang dipanggil frontend. Tidak ada mismatch URL atau method.

### 3.5 Halaman dan Tombol

| Halaman | Form | Tombol | Validasi Frontend |
|---------|------|--------|-------------------|
| LoginPage | email + password | Login | Ya (HTML required) |
| ProductsPage | Product + Units + Prices | Tambah, Edit, Aktif/Nonaktif | Ya (required fields, min items) |
| CategoriesPage (tab) | name + description | Tambah, Edit | Ya |
| UnitsPage (tab) | name + abbreviation | Tambah, Edit | Ya |
| SuppliersPage (tab) | name + phone + address + status | Tambah, Edit | Ya |
| CustomersPage (tab) | name + phone + address + status | Tambah, Edit | Ya |
| StockPage | — (read only) | Filter | — |
| MovementsPage | — (read only) | Filter | — |
| AdjustmentsPage | product + physical_count + reason | Tambah Ajuan, Setujui, Tolak | Ya |
| PurchaseFormPage | supplier + date + items | Simpan Draft, Posting | Ya (line validation) |
| PurchaseDetailPage | — | Post, Terima Barang, Batal | — |
| PurchaseListPage | — | Filter, Buat Baru | — |
| SalesFormPage | customer + date + items | Simpan Draft, Posting | Ya (line validation) |
| SalesDetailPage | — | Post, Batal, Lihat Faktur | — |
| SalesListPage | — | Filter, Buat Baru | — |
| StockReportPage | filter + export | Cetak/Export | — |
| PurchaseReportPage | filter + export | Cetak/Export | — |
| SalesReportPage | filter + export | Cetak/Export | — |
| ValuationReportPage | — (blocked) | — | — |
| DashboardPage | filter period | Pilih period | — |
| GoogleSheetsPage | — | Sync Now, Retry | — |
| UsersPage | role + status | Edit Role, Toggle Status | Ya |
| ProfilePage | — (read only) | — | — |

### 3.6 Mock Data

File `src/mocks/db.ts` berisi data seed deterministik:
- 4 kategori, 5 satuan, 4 supplier, 4 pelanggan
- 8 produk (7 aktif, 1 tidak aktif)
- Stok balance, movements, adjustments
- PO dan SO dengan berbagai status
- 5 user mock sesuai semua role

Data mock konsisten dan cukup untuk demo/development.

### 3.7 Autentikasi Frontend

- `AuthContext` menyimpan sesi **in-memory** (tidak ada localStorage/sessionStorage)
- Logout membersihkan state meskipun backend call gagal
- `RequireAuth` guard redirect ke `/login` jika tidak ada sesi
- `RequirePermission` guard render `AccessDeniedPage` jika permission tidak ada
- **Masalah:** Setelah refresh browser, sesi hilang karena in-memory. Untuk mode API (non-mock), user harus login lagi setiap refresh. Backend session via cookie tetap valid, tapi frontend state hilang. Perlu `GET /auth/me` dipanggil saat app mount.

---

## 4. Database Migrations — Kompatibilitas SQLite

Semua migration **kompatibel dengan SQLite** kecuali:

1. **`ilike` di controller** — bukan masalah migration, tapi masalah query runtime.
2. **`lockForUpdate()` di service** — bukan masalah migration, tapi tidak berfungsi di SQLite.
3. **Enum kolom** (`status`, `movement_type`, dll) — SQLite menyimpannya sebagai TEXT. Laravel Blueprint menggunakan `CHECK constraint` untuk enum di SQLite (sejak Laravel 10). Ini OK.

---

## 5. Testing

### Backend
- File test: `tests/Feature/ExampleTest.php` dan `tests/Unit/ExampleTest.php`
- Keduanya hanya berisi default Laravel boilerplate (`assertTrue(true)`)
- **Tidak ada** feature test untuk auth, CRUD, inventory, purchase, sales
- `.env.testing` menggunakan SQLite in-memory (`database/testing.sqlite`)

### Frontend
- Vitest + Testing Library
- File test aktif: `src/services/master.test.ts`, `src/features/auth/auth.test.ts`, `src/features/dashboard/dashboard.test.ts`, `src/lib/formatters.test.ts`, `src/services/transactions.test.ts`
- Tests hanya menguji **mock adapters**, bukan API adapters
- Coverage: service layer (unit), tidak ada E2E

---

## 6. Dependencies

### Backend
| Package | Versi | Catatan |
|---------|-------|---------|
| `laravel/framework` | ^10.10 | OK |
| `laravel/sanctum` | ^3.3 | OK |
| `spatie/laravel-permission` | * | Wildcard — tidak terpinned |
| `maatwebsite/excel` | * | Wildcard — tidak terpinned, belum dipakai di controller manapun |
| `guzzlehttp/guzzle` | ^7.2 | OK |

**`maatwebsite/excel`** ter-install tapi tidak ada controller yang menggunakannya. Report export belum diimplementasikan di backend.

### Frontend
| Package | Versi |
|---------|-------|
| React | ^19.3.1 |
| Vite | ^8.4.0 |
| TypeScript | ~7.0.2 |
| TanStack Query | ^5.108.6 |
| React Router | ^7.18.7 |
| Tailwind CSS | ^4.3.5 |

---

## 7. Keamanan

| Item | Status |
|------|--------|
| Session cookie (tidak LocalStorage) | ✅ Aman |
| CSRF via Sanctum | ✅ Ada |
| Password hashed (`bcrypt`) | ✅ Ya |
| Input validation di controller | ✅ Semua form endpoint |
| Rate limiting pada login | ❌ Tidak ada |
| Authorization check per endpoint | ❌ Tidak ada (semua auth:sanctum sama) |
| Secrets di kode | ✅ Tidak ada |
| Error response tidak bocor internal | ✅ Frontend filter via ApiError |
| SQL injection | ✅ Eloquent parameterized query |
| XSS | ✅ React auto-escape |
| CORS config | Perlu dicek di `config/cors.php` |

---

## 8. Konflik Dokumentasi

| Dokumen | Klaim | Realitas |
|---------|-------|----------|
| `backend/README.md` | PostgreSQL 14+ wajib | SQLite digunakan di `.env` |
| `backend/.env.example` | MySQL (Laravel default) | Backend pakai SQLite |
| `SETUP_POSTGRESQL.md` | File disebutkan di root README | File tidak ada |
| `backend/README.md` | Folder frontend ada di `../erp` | Frontend ada di `../frontend` |
