# SQLITE COMPATIBILITY REPORT — BUG-001 Remediation

**Status:** FIXED (terverifikasi via 69 backend test lulus)

---

## Root Cause

Seluruh 11 controller memakai operator `ilike` (PostgreSQL-only) untuk fitur pencarian. SQLite tidak mengenal `ilike` — setiap query search akan throw `QueryException` / `PDOException` di production.

Mekanisme kedua: `lockForUpdate()` (SELECT ... FOR UPDATE) di 2 service — SQLite mengabaikan diam-diam, memberi rasa aman palsu terhadap race condition nomor dokumen.

---

## File yang Diperbaiki

### BUG-001 — `ilike` (11 file)

Semua diganti ke `whereRaw('LOWER(kolom) LIKE ?', [binding])` — parameter binding, case-insensitive untuk ASCII dan non-ASCII, kompatibel SQLite/MySQL/PostgreSQL.

| File | Perubahan |
|---|---|
| `CategoryController.php` | search name + description → LOWER LIKE |
| `UnitController.php` | search name + abbreviation → LOWER LIKE |
| `SupplierController.php` | search name + contact_person + phone → LOWER LIKE |
| `CustomerController.php` | search name + phone → LOWER LIKE |
| `ProductController.php` | search name + sku → LOWER LIKE |
| `StockController.php` | search name + sku → LOWER LIKE |
| `MovementController.php` | reference search → LOWER LIKE |
| `AdjustmentController.php` | reason search → LOWER LIKE |
| `PurchaseOrderController.php` | purchase_number search → LOWER LIKE |
| `SalesOrderController.php` | sales_number search → LOWER LIKE |
| `UserController.php` | name + email search → LOWER LIKE |

**Verifikasi:** `Select-String 'ilike'` di seluruh controller = 0 hasil.

### BUG-002/016 — `lockForUpdate` (2 file)

| File | Perubahan |
|---|---|
| `NumberGeneratorService.php | `lockForUpdate()` dihapus. Diganti: hitung count (dengan `withTrashed()`), nomor kandidat, unique DB constraint sebagai arbiter final, `withRetry()` loop (max 10, backoff usleep) saat `UniqueConstraintViolationException` |
| `InventoryService.php` | `lockForUpdate()` dihapus — DB::transaction + pengecekan stok cukup tetap jadi penjaga (SQLite serialisasi write bawaan) |
| `PurchaseService.php` | create dibungkus `withRetry()` |
| `SalesService.php` | create + Invoice::create dibungkus `withRetry()` |

### Bug tambahan yang ditemukan saat remediasi

| Bug | File | Perubahan |
|---|---|---|
| `whereBetween('date', [$from,$to])` tidak match kolom `date` yang disimpan `'Y-m-d 00:00:00'` | `DashboardController.php` | summary + recentTransactions diganti `whereDate('date','>=',$from)->whereDate('date','<=',$to)` |
| `AuthController` crash "Session store not set" saat session tidak tersedia | `AuthController.php` | cek `$request->hasSession()` sebelum regenerate/invalidate |
| Custom exception handler membuang header `Retry-After` | `Handler.php` | `$response->headers->add($e->getHeaders())` untuk HttpException |

---

## Test Case (SQLite in-memory, terisolasi)

| Test | Hasil |
|---|---|
| Search product by name (case-insensitive) | ✅ |
| Search product by SKU | ✅ |
| Search category (partial, mixed-case) | ✅ |
| Search supplier (name, contact, phone) | ✅ |
| Search customer (name, phone) | ✅ |
| Search transaction (purchase/sales number) | ✅ |
| Search movement by reference | ✅ |
| Search input kosong → semua data | ✅ |
| Search karakter khusus (`50%' --`, `p_c's`, `air%'_`) → tanpa SQL error | ✅ |
| Sequential PO number (PO-YEAR-0001, 0002) | ✅ |
| Sequential SO + invoice number | ✅ |
| Duplicate submission → nomor unik tetap | ✅ |
| Unique constraint DB violation → exception ter-expect | ✅ |
| Rollback transaksi saat item invalid | ✅ |

**Total:** 69 test, 244 assertion, semua lulus (SQLite `:memory:`).

---

## Kesimpulan

- Tidak ada lagi SQL yang PostgreSQL-specific.
- Semua search pakai parameter binding (tidak ada string interpolation input user).
- Nomor dokumen dijamin unik oleh DB constraint + retry; format `{PREFIX}-{YEAR}-{NNNN}` tidak berubah.
