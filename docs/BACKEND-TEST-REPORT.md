# BACKEND TEST REPORT — BUG-012 Remediation

**Status:** FIXED — 69 test, 244 assertion, semua lulus

```
PHPUnit 10.5.67 — PHP 8.3.37
Configuration: backend/phpunit.xml
Database: SQLite :memory: (terisolasi per test class via RefreshDatabase)
```

---

## Hasil Eksekusi

```
............................ ................................ 65 / 69 (94%)
Time: 00:14.334, Memory: 46.00 MB
OK (69 tests, 244 assertions)
```

---

## Struktur Test

| File | Test | Cakupan |
|---|---|---|
| `AuthTest` | 8 | login/logout/me/CSRF/inactive/401 |
| `LoginRateLimitTest` | 4 | 429, Retry-After, non-leak, isolasi email |
| `AuthorizationTest` | 19 | 403/401 untuk seluruh grup role-endpoint |
| `MasterDataCrudTest` | 9 | CRUD kategori/satuan/supplier/pelanggan/produk + search |
| `InventoryAdjustmentTest` | 6 | stok, movement, adjustment workflow, negative stock, konversi |
| `PurchaseFlowTest` | 9 | draft, post, receive, cancel, nomor unik, rollback, duplikat |
| `SalesFlowTest` | 7 | draft, post, overselling, invoice, cancel, nomor sekuensial |
| `DashboardReportTest` | 7 | summary count/total, recent transactions, report filter, valuation 503 |

Trait `tests/Concerns/InteractsWithTenantData` — fixture bersama: seeder roles, user factory per role, master data idempotent.

---

## Cakupan Requirement per Kategori

### AUTHENTICATION
- Login ✅, Logout ✅, Session ✅, User status ✅, CSRF ✅

### AUTHORIZATION
- 5 role × endpoint grup ✅, 401 unauthenticated (18 endpoint) ✅, 403 tanpa permission ✅

### MASTER DATA
- Product CRUD ✅ (+ validasi conversion factor, SKU duplikat, status toggle)
- Category CRUD ✅ (+ unique name)
- Unit CRUD ✅ (+ unique abbreviation)
- Supplier CRUD ✅
- Customer CRUD ✅

### INVENTORY
- Unit conversion ✅ (dus ×12 → base)
- Stock balance ✅, Stock movement (IN/OUT/ADJUSTMENT) ✅
- Stock adjustment (request → approve/reject, self-approval block) ✅
- Minimum stock (low flag) ✅
- Prevent negative stock ✅ (RuntimeException "tidak mencukupi")

### PURCHASING
- Draft (tanpa ubah stok) ✅, Posting (DRAFT→WAITING_RECEIPT) ✅
- Receiving (stok naik, movement IN) ✅, Double receive ditolak ✅

### SALES
- Draft ✅, Posting (stok turun + invoice otomatis) ✅
- Stock validation ✅, Overselling prevention ✅
- Sequential number (SO-0001/0002, INV-0001/0002) ✅

### TRANSACTION INTEGRITY
- Rollback (PO dengan unit invalid → 0 record tersisa) ✅
- Duplicate submission (double-click → 2 PO, nomor unik) ✅
- Document number uniqueness (DB constraint violation terverifikasi) ✅
- Retry conflict — via `withRetry()` (UniqueConstraintViolationException handling) ✅

### REPORTING
- Report filters (date range, empty range) ✅
- Correct totals (subtotal sum) ✅
- Invoice data (customer, items, total, number format) ✅

---

## Frontend Test (tambahan)

```
Vitest 4.1.12 — Test Files 5 passed (5), Tests 54 passed (54)
```

Fix: `vitest.config.ts` men-set `VITE_USE_MOCK=true` agar service test memakai mock adapter (sebelumnya mengarah ke API adapter dan gagal network).

Lint: oxlint exit 0 (2 warning non-blocking). Build: `tsc -b && vite build` sukses.

---

## Instruksi Menjalankan

```bash
cd backend
php vendor/phpunit/phpunit/phpunit
```

Prasyarat: PHP 8.3 (lock file), extension `pdo_sqlite`, `sqlite3`, `mbstring`, `openssl`, `zip`, `gd`, `fileinfo`, `curl`.
