# BUG AND ISSUE REPORT — Integrated Warehouse ERP

**Tanggal audit:** 2025-01  
**Basis:** Inspeksi kode langsung

Tingkat keparahan: 🔴 Critical | 🟠 High | 🟡 Medium | 🟢 Low | 🔵 Info

---

## BUG-001 — `ilike` Tidak Kompatibel dengan SQLite

**Severity:** 🔴 Critical  
**Kategori:** SQL Incompatibility  
**Ditemukan di:** 11 controller

### File yang terdampak

| File | Baris |
|------|-------|
| `AdjustmentController.php` | 18 |
| `MovementController.php` | 15 |
| `StockController.php` | 14 |
| `CategoryController.php` | 14 |
| `CustomerController.php` | 14 |
| `ProductController.php` | 18 |
| `SupplierController.php` | 14 |
| `UnitController.php` | 14 |
| `PurchaseOrderController.php` | 16 |
| `SalesOrderController.php` | 17 |
| `UserController.php` | 13 |

### Penjelasan

`ilike` adalah operator case-insensitive LIKE milik **PostgreSQL**. SQLite tidak mengenal `ilike`. Eksekusi query akan throw `PDOException` atau `QueryException` di production saat user menggunakan fitur search.

### Contoh kode bermasalah

```php
// CategoryController.php line 14
$q->where('name', 'ilike', "%{$s}%")->orWhere('description', 'ilike', "%{$s}%");
```

### Perbaikan yang disarankan

Ganti `ilike` dengan `like` (SQLite LIKE sudah case-insensitive untuk ASCII). Jika ingin case-insensitive untuk karakter non-ASCII, gunakan `LOWER()`:

```php
// Opsi 1 — SQLite compatible (ASCII):
$q->where('name', 'like', "%{$s}%");

// Opsi 2 — Universal (semua DB):
$q->whereRaw('LOWER(name) LIKE ?', ['%' . strtolower($s) . '%']);
```

---

## BUG-002 — `lockForUpdate()` Tidak Berfungsi di SQLite

**Severity:** 🟠 High  
**Kategori:** Concurrency / SQL Incompatibility  
**Ditemukan di:** `InventoryService.php`, `NumberGeneratorService.php`

### Penjelasan

`lockForUpdate()` mengeluarkan `SELECT ... FOR UPDATE` yang merupakan fitur row-level locking. SQLite tidak mendukung ini. Di SQLite, pernyataan ini **diabaikan secara diam-diam** (tidak error, tapi tidak mengunci apapun).

Dampak:
- Pada `InventoryService`: race condition saat dua request bersamaan mengubah `stock_balances`
- Pada `NumberGeneratorService`: duplikasi nomor dokumen (PO-2025-0001 bisa dibuat dua kali)

### Perbaikan yang disarankan

Untuk SQLite single-instance development: dampak minimal karena PHP single-threaded per request.

Untuk production yang sesungguhnya: migrasi ke MySQL/PostgreSQL, atau gunakan `DB::transaction()` dengan `EXCLUSIVE` lock level untuk SQLite.

---

## BUG-003 — Session Hilang Setelah Page Refresh

**Severity:** 🟠 High  
**Kategori:** Authentication / UX  
**Ditemukan di:** `frontend/src/features/auth/AuthContext.tsx`

### Penjelasan

`AuthContext` menyimpan sesi **in-memory** (`useState`). Saat user melakukan refresh browser:
1. React state ter-reset → `session = null`
2. `RequireAuth` mendeteksi `session === null` → redirect ke `/login`
3. Padahal cookie Sanctum masih valid di browser

User harus login ulang setiap kali refresh, meskipun backend session masih aktif.

### Perbaikan yang disarankan

Tambahkan `useEffect` di `AuthProvider` yang memanggil `GET /api/auth/me` saat mount:

```tsx
useEffect(() => {
  if (env.useMock) return; // mock mode tidak perlu hydrate
  setIsAuthenticating(true);
  apiRequest<{ data: User }>('/api/auth/me')
    .then(res => setSession({ user: res.data }))
    .catch(() => setSession(null)) // 401 = sesi expired
    .finally(() => setIsAuthenticating(false));
}, []);
```

---

## BUG-004 — Backend Authorization Tidak Diterapkan di Controller

**Severity:** 🟠 High  
**Kategori:** Security  
**Ditemukan di:** Semua API controller (15 controller)

### Penjelasan

Semua endpoint berada di dalam middleware `auth:sanctum`, artinya hanya memverifikasi bahwa user sudah login. Tidak ada pemeriksaan **role atau permission** di level controller.

Contoh konsekuensi:
- `staff_gudang` bisa memanggil `PATCH /users/:id/role` (seharusnya hanya `super_admin`)
- `staff_penjualan` bisa memanggil `POST /inventory/adjustments/{id}/approve` (seharusnya hanya `admin_gudang`)
- `management` (read-only) bisa memanggil semua endpoint POST/PUT/PATCH

### Perbaikan yang disarankan

Tambahkan gate check per endpoint. Contoh:

```php
// AdjustmentController.php
public function approve(Request $request, StockAdjustment $adjustment): JsonResponse
{
    $this->authorize('inventory.adjust.approve'); // tambahkan ini
    // ... rest of method
}
```

Atau tambahkan middleware per route di `api.php`:

```php
Route::post('/inventory/adjustments/{adjustment}/approve', [...])
    ->middleware('can:inventory.adjust.approve');
```

---

## BUG-005 — `RECEIVED` Status Tidak Terpakai di Purchase Order

**Severity:** 🟡 Medium  
**Kategori:** Business Logic Inconsistency  
**Ditemukan di:** `2026_01_01_000004_create_purchase_tables.php`, `PurchaseService.php`

### Penjelasan

Enum status `purchase_orders` mendefinisikan:
```php
['DRAFT', 'WAITING_RECEIPT', 'RECEIVED', 'COMPLETED', 'CANCELLED']
```

Namun `PurchaseService::receive()` langsung mengubah status dari `WAITING_RECEIPT` ke `COMPLETED`, **melewati** status `RECEIVED`.

```php
// PurchaseService.php
$po->update(['status' => 'COMPLETED']); // RECEIVED tidak pernah digunakan
```

Ini membuat status `RECEIVED` tidak berguna. Jika PRD membutuhkan dua langkah (barang diterima secara fisik → dikonfirmasi), flow ini salah.

### Perbaikan yang disarankan

Pilih salah satu:
1. Hapus `RECEIVED` dari enum jika memang tidak dibutuhkan
2. Implementasikan flow dua langkah: `WAITING_RECEIPT → RECEIVED → COMPLETED`

---

## BUG-006 — `StockBalance::$casts` Mendefinisikan `updated_at` tapi `$timestamps = false`

**Severity:** 🟢 Low  
**Kategori:** Code Quality / Model Inconsistency  
**Ditemukan di:** `app/Models/StockBalance.php`

### Penjelasan

```php
class StockBalance extends Model {
    public $timestamps = false;
    protected $casts = ['quantity_base' => 'decimal:4', 'updated_at' => 'datetime'];
    // ...
}
```

`$timestamps = false` memberitahu Eloquent untuk tidak mengatur `created_at`/`updated_at` secara otomatis. Namun `$casts` mendaftarkan `updated_at` sebagai `datetime`. Eloquent tidak akan menerapkan cast ini karena manajemen timestamp dinonaktifkan.

Kolom `updated_at` di-update manual di `InventoryService`:
```php
$balance->updated_at = now();
$balance->save();
```

Ini berfungsi, tapi `$casts` untuk `updated_at` tidak berdampak apapun dan menyesatkan.

---

## BUG-007 — `SalesService::cancel()` Hanya Bisa Batalkan DRAFT

**Severity:** 🟡 Medium  
**Kategori:** Business Logic  
**Ditemukan di:** `app/Services/SalesService.php`

### Penjelasan

```php
public function cancel(SalesOrder $so): SalesOrder
{
    if ($so->status !== 'DRAFT') throw new \RuntimeException('Hanya DRAFT yang bisa dibatalkan.');
    // ...
}
```

SO dengan status `COMPLETED` tidak bisa dibatalkan. Ini berarti tidak ada mekanisme untuk reverse transaksi penjualan yang sudah selesai. Jika user memposting SO dan perlu membatalkan, tidak ada cara.

**Dampak:** Stok yang sudah berkurang saat posting tidak bisa dikembalikan via UI/API yang ada.

**Catatan:** Ini mungkin disengaja (PRD perlu dikonfirmasi), tapi perlu didokumentasikan secara eksplisit.

---

## BUG-008 — `maatwebsite/excel` Ter-install tapi Tidak Digunakan

**Severity:** 🟢 Low  
**Kategori:** Dependency Bloat  
**Ditemukan di:** `backend/composer.json`

### Penjelasan

Package `maatwebsite/excel` dengan wildcard versi (`"*"`) ter-install di composer.json, tapi tidak ada satu pun controller, service, atau command yang menggunakannya. Report export belum diimplementasikan.

### Dampak
- Wildcard `"*"` berisiko breaking change saat `composer update`
- Dependency tidak perlu menambah bundle size

---

## BUG-009 — `spatie/laravel-permission` Versi Wildcard

**Severity:** 🟡 Medium  
**Kategori:** Dependency Risk  
**Ditemukan di:** `backend/composer.json`

### Penjelasan

```json
"spatie/laravel-permission": "*"
```

Wildcard memungkinkan major version bump saat `composer update` yang bisa breaking.

### Perbaikan

Pin ke versi yang terbukti berfungsi:
```json
"spatie/laravel-permission": "^6.0"
```

---

## BUG-010 — Backend README Menyebut PostgreSQL, Realita SQLite

**Severity:** 🟡 Medium  
**Kategori:** Documentation Mismatch  
**Ditemukan di:** `backend/README.md`

### Penjelasan

`backend/README.md` mendokumentasikan setup PostgreSQL lengkap (install, buat database, php extension `pdo_pgsql`). Namun `backend/.env` aktif menggunakan `DB_CONNECTION=sqlite`.

Situasi ini membingungkan developer baru yang akan mengikuti README dan mendapat error.

### Detail konflik

| Dokumen | Klaim |
|---------|-------|
| `backend/README.md` | PostgreSQL 14+, extension pdo_pgsql |
| `backend/.env.example` | MySQL (Laravel default skeleton) |
| `backend/.env` | SQLite (`database/erp_warehouse.sqlite`) |
| `SETUP_POSTGRESQL.md` | File disebutkan di root README, **tidak ada di filesystem** |

---

## BUG-011 — Tidak Ada Rate Limiting pada Login Endpoint

**Severity:** 🟠 High  
**Kategori:** Security  
**Ditemukan di:** `backend/routes/api.php`

### Penjelasan

```php
Route::post('/auth/login', [AuthController::class, 'login']); // tidak ada throttle
```

Endpoint login tidak dilindungi `throttle` middleware. Rentan terhadap brute-force attack.

### Perbaikan

```php
Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware('throttle:10,1'); // max 10 request per menit
```

---

## BUG-012 — Tidak Ada Backend Test yang Bermakna

**Severity:** 🟠 High  
**Kategori:** Quality / Testing  
**Ditemukan di:** `backend/tests/`

### Penjelasan

Hanya ada 2 file test:
- `tests/Feature/ExampleTest.php` — boilerplate Laravel (`assertTrue(true)`)
- `tests/Unit/ExampleTest.php` — boilerplate Laravel (`assertTrue(true)`)

Tidak ada test untuk:
- Auth flow (login/logout)
- CRUD master data
- Inventory mutations (increase/decrease stock)
- Purchase/Sales flow end-to-end
- Number generation
- Role-based access

---

## BUG-013 — `ProductsPage` Menggabungkan 5 Sub-modul dalam Satu File

**Severity:** 🟢 Low  
**Kategori:** Code Maintainability  
**Ditemukan di:** `frontend/src/features/master/ProductsPage.tsx`

### Penjelasan

Halaman `ProductsPage` adalah multi-tab yang berisi Products + Categories + Units + Suppliers + Customers. Semua logika, state, dan form ada dalam satu komponen. File ini kemungkinan sangat panjang dan sulit di-maintain.

**Catatan:** Ini sesuai komentar kode ("Tab di dalam halaman ini menggantikan halaman terpisah"), jadi ini keputusan arsitektur, bukan bug. Namun perlu diperhatikan jika file tumbuh lebih besar.

---

## BUG-014 — `AuthContext` Tidak Ada Session Hydration saat App Mount

**Severity:** 🟠 High  
**Kategori:** UX / Session  
**Ditemukan di:** `frontend/src/features/auth/AuthContext.tsx`  
*(Duplikasi dari BUG-003, dipisah untuk tracking)*

Lihat detail di BUG-003.

---

## BUG-015 — `CORS` Config Belum Diverifikasi

**Severity:** 🟡 Medium  
**Kategori:** Security / Configuration  
**Ditemukan di:** `backend/config/cors.php`

### Penjelasan

Audit tidak memeriksa `config/cors.php` secara eksplisit. Untuk Sanctum SPA, konfigurasi CORS harus memperbolehkan `credentials: true` dan `allowed_origins` harus berisi domain frontend yang benar (bukan `*`).

### Yang perlu diverifikasi

```php
// config/cors.php — pastikan:
'supports_credentials' => true,
'allowed_origins' => ['http://localhost:5173'],
// BUKAN 'allowed_origins' => ['*'] — ini tidak kompatibel dengan credentials
```

---

## BUG-016 — `NumberGeneratorService` Rentan Race Condition di SQLite

**Severity:** 🟡 Medium  
**Kategori:** Concurrency  
**Ditemukan di:** `app/Services/NumberGeneratorService.php`

### Penjelasan

Lihat BUG-002. Nomor dokumen digenerate dengan `count() + 1`. Di bawah beban concurrent:

```php
$count = PurchaseOrder::whereYear('date', $year)->lockForUpdate()->count();
return "PO-{$year}-" . str_pad($count + 1, 4, '0', STR_PAD_LEFT);
```

Jika dua request masuk bersamaan, keduanya mendapat `count = 5`, keduanya membuat `PO-2025-0006`. Konflik nomor dokumen.

**Dampak di SQLite:** Rendah (PHP request tidak benar-benar concurrent di SQLite single-file DB). Tinggi di production MySQL/PostgreSQL jika `lockForUpdate` tidak berfungsi.

---

## RINGKASAN BUG

| ID | Severity | Kategori | Status |
|----|----------|----------|--------|
| BUG-001 | 🔴 Critical | SQL Incompatibility (`ilike` vs SQLite) | Open |
| BUG-002 | 🟠 High | `lockForUpdate` tidak berfungsi di SQLite | Open |
| BUG-003 | 🟠 High | Session hilang setelah page refresh | Open |
| BUG-004 | 🔴 Critical | Tidak ada backend authorization per endpoint | Open |
| BUG-005 | 🟡 Medium | `RECEIVED` status tidak terpakai | Open |
| BUG-006 | 🟢 Low | `$casts` `updated_at` di model `timestamps=false` | Open |
| BUG-007 | 🟡 Medium | Sales cancel hanya untuk DRAFT | Open |
| BUG-008 | 🟢 Low | `maatwebsite/excel` tidak digunakan | Open |
| BUG-009 | 🟡 Medium | Wildcard versi dependency Spatie | Open |
| BUG-010 | 🟡 Medium | Dokumentasi DB mismatch (PostgreSQL vs SQLite) | Open |
| BUG-011 | 🟠 High | Tidak ada rate limiting pada login | Open |
| BUG-012 | 🟠 High | Tidak ada backend test bermakna | Open |
| BUG-013 | 🟢 Low | `ProductsPage` terlalu besar (multi-tab) | Open |
| BUG-014 | 🟠 High | Tidak ada session hydration saat app mount | Open |
| BUG-015 | 🟡 Medium | CORS config belum diverifikasi | Open |
| BUG-016 | 🟡 Medium | Race condition nomor dokumen | Open |

**Total:** 2 Critical, 5 High, 5 Medium, 4 Low
