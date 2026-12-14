# CORE BUSINESS VALIDATION REPORT

**Task:** Final Core Validation and Business Logic Hardening  
**Tanggal pengerjaan:** 2026-12-09  
**Tanggal audit awal:** 2026-12-09 (sesi sebelumnya)  
**Tanggal remediasi bug:** 2026-12-09  
**Status:** ✅ LULUS — semua critical dan high issues diperbaiki

---

## 1. Verifikasi Remediasi Sebelumnya

### SQLite Search Compatibility (BUG-001)
Verifikasi ulang:
```
Select-String -Path app\Http\Controllers\**\*.php -Pattern 'ilike' → 0 matches
```
✅ **Bersih**

### Backend Authorization (BUG-004)
Route list: 53 endpoint, semua dengan middleware `can:{permission}`.  
Test AuthorizationTest: **21 test, 48 assertions — semua lulus**.  
Test ReadPermissionTest: **16 test baru — semua lulus**.  
✅ **Terkonfirmasi**

### Session Hydration (BUG-003/014)
`AuthContext.tsx` memanggil `GET /api/auth/me` saat mount.  
`RequireAuth.tsx` tunggu `isHydrated` sebelum redirect.  
✅ **Terkonfirmasi** (kode + build lulus)

### Unique Document Numbers (BUG-002/016)
`NumberGeneratorService` pakai `withRetry()` + DB unique constraint.  
Test PurchaseFlowTest: sequential numbers, duplicate submission, constraint.  
✅ **Terkonfirmasi**

### Login Rate Limiting (BUG-011)
`throttle:auth` 10/menit per IP+email, `Retry-After` header.  
Test LoginRateLimitTest: **4 test — semua lulus**.  
✅ **Terkonfirmasi**

### Backend Automated Tests (BUG-012)
**92 test total, 280 assertions — semua lulus** (10 test class).  
✅ **Terkonfirmasi**

### Documentation Consistency (BUG-010)
`backend/README.md` dan `.env.example` semuanya SQLite.  
✅ **Terkonfirmasi**

---

## 2. Sales Price Authority (Task §2)

**Masalah:** `selling_price` diterima dari frontend — manipulasi harga dari browser memungkinkan.

**Perbaikan:**
- `PriceResolverService` — resolve dari `product_prices` tabel berdasarkan `effective_date <= tanggal`
- `SalesOrderController` — hapus `items.*.selling_price` dari validasi
- `SalesService` — pakai resolved price, simpan sebagai snapshot
- `SalesFormPage.tsx` — hapus input harga manual, tampilkan preview saja
- `SalesItemInput` type — hapus `sellingPrice` field

**Hasil test:** 7 test `SalesPriceAuthorityTest` — semua lulus.  
✅ **FIXED**

---

## 3. Decimal Precision (Task §3)

**Masalah:** PHP float `*` dan `+` untuk money — rentan IEEE 754 rounding error.

**Perbaikan:**
- `DecimalService` — BCMath wrapper (built-in PHP, no dependency)
- `SalesService`, `PurchaseService`, `InventoryService` — semua arithmetic via BCMath
- `MONEY_SCALE=2`, `QUANTITY_SCALE=4`

**Hasil test:** `3 × 0.10 = '0.30'` (bukan `0.30000000000000004`).  
✅ **FIXED**

---

## 4. Read Permissions untuk Master Data (Task §4)

**Masalah:** `GET /categories` dan `GET /units` butuh `categories.manage` / `units.manage` — padahal staff gudang dan staff penjualan perlu baca data ini untuk form transaksi tanpa diberi akses write.

**Perbaikan:**
- Tambah `categories.view` dan `units.view` permissions (seeder + routes + frontend)
- Route: `GET /categories` → `can:categories.view`, `POST/PUT` → `can:categories.manage`
- Route: `GET /units` → `can:units.view`, `POST/PUT` → `can:units.manage`
- Semua 5 role dapat `categories.view` dan `units.view`
- `staff_penjualan` mendapat `customers.manage` (butuh tambah/edit pelanggan)

**Hasil test:** 16 test `ReadPermissionTest` — semua lulus.  
✅ **FIXED**

---

## 5. Security Cleanup (Task §5)

- `.gitignore` diperluas: backup sqlite dan testing.sqlite ter-ignore
- `AdminUserSeeder` pakai `env('ADMIN_EMAIL')` / `env('ADMIN_PASSWORD')` sebagai override
- `firstOrCreate` di seeder — re-run tidak reset password admin yang sudah ada
- Warning CLI saat seeder jalan
- Tidak ada credential di kode, build, atau docs

✅ **FIXED**

---

## 6. Final Test Results

### Backend (PHP 8.3.37 / PHPUnit 10.5.67 / SQLite :memory:)

| Class | Tests | Assertions |
|---|---|---|
| AuthTest | 8 | 18 |
| LoginRateLimitTest | 4 | 16 |
| AuthorizationTest | 21 | 48 |
| MasterDataCrudTest | 7 | 48 |
| InventoryAdjustmentTest | 6 | 28 |
| PurchaseFlowTest | 10 | 34 |
| SalesFlowTest | 7 | 31 |
| DashboardReportTest | 6 | 21 |
| SalesPriceAuthorityTest | 7 | 20 |
| ReadPermissionTest | 16 | 16 |
| **TOTAL** | **92** | **280** |

**Hasil: OK — 92/92 lulus, 0 failure.**

### Frontend (Vitest 4.1.12 / Node 24.19.0)

```
Test Files  5 passed (5)
     Tests  57 passed (57)
```

- `auth.test.ts` — 10 test (permissions matrix includes categories.view, units.view)
- `formatters.test.ts` — 16 test
- `dashboard.test.ts` — 5 test
- `master.test.ts` — 15 test
- `transactions.test.ts` — 11 test (8 baru: price authority)

**Hasil: 57/57 lulus.**

### Build

```
tsc -b && vite build → ✓ built in 1.34s (exit 0)
```

### Lint

```
oxlint → exit 0 (2 warning pre-existing)
```

---

## 7. Files Modified in This Session

### Backend (New)
- `app/Services/PriceResolverService.php`
- `app/Services/DecimalService.php`
- `tests/Feature/SalesPriceAuthorityTest.php`
- `tests/Feature/ReadPermissionTest.php`

### Backend (Modified)
- `app/Services/SalesService.php` — price authority + BCMath
- `app/Services/PurchaseService.php` — BCMath
- `app/Services/InventoryService.php` — BCMath, clean comments
- `app/Http/Controllers/Api/Sales/SalesOrderController.php` — hapus selling_price validasi
- `app/Providers/AppServiceProvider.php` — register PriceResolverService
- `database/seeders/RolesAndPermissionsSeeder.php` — categories.view, units.view
- `database/seeders/AdminUserSeeder.php` — env override + warning
- `routes/api.php` — pisah categories.view vs categories.manage
- `.gitignore` (root) — tambah backup sqlite

### Frontend (Modified)
- `src/types/index.ts` — tambah categories.view, units.view permission; hapus sellingPrice dari SalesItemInput
- `src/config/permissions.ts` — sinkron dengan backend seeder
- `src/services/salesService.ts` — API: hapus selling_price; Mock: resolve dari productPrices
- `src/services/transactions.test.ts` — 8 test baru price authority
- `src/features/sales/SalesFormPage.tsx` — hapus input harga, tampilkan preview saja
