# AUTHORIZATION MATRIX — Integrated Warehouse ERP

**Status:** IMPLEMENTED (BUG-004 remediation)  
**Mekanisme:** Route middleware `can:{permission}` (Laravel Gate via Spatie Permission)  
**Prinsip:** Deny-by-default — endpoint tanpa permission yang cocok menolak akses

---

## Permission → Role Matrix

| Permission | super_admin | admin_gudang | staff_gudang | staff_penjualan | management |
|---|---|---|---|---|---|
| dashboard.view | ✅ | ✅ | ✅ | ✅ | ✅ |
| users.manage | ✅ | ❌ | ❌ | ❌ | ❌ |
| products.view | ✅ | ✅ | ✅ | ✅ | ✅ |
| products.manage | ✅ | ✅ | ❌ | ❌ | ❌ |
| categories.manage | ✅ | ✅ | ❌ | ❌ | ❌ |
| units.manage | ✅ | ✅ | ❌ | ❌ | ❌ |
| suppliers.view | ✅ | ✅ | ✅ | ❌ | ✅ |
| suppliers.manage | ✅ | ✅ | ❌ | ❌ | ❌ |
| customers.view | ✅ | ✅ | ❌ | ✅ | ✅ |
| customers.manage | ✅ | ❌ | ❌ | ❌ | ❌ |
| inventory.view | ✅ | ✅ | ✅ | ✅ | ✅ |
| inventory.adjust.request | ✅ | ❌ | ✅ | ❌ | ❌ |
| inventory.adjust.approve | ✅ | ✅ | ❌ | ❌ | ❌ |
| purchases.view | ✅ | ✅ | ✅ | ❌ | ✅ |
| purchases.manage | ✅ | ✅ | ❌ | ❌ | ❌ |
| sales.view | ✅ | ❌* | ❌ | ✅ | ✅ |
| sales.manage | ✅ | ❌* | ❌ | ✅ | ❌ |
| sales.invoice | ✅ | ❌* | ❌ | ✅ | ❌ |
| reports.view | ✅ | ✅ | ❌ | ❌ | ✅ |
| integrations.manage | ✅ | ❌ | ❌ | ❌ | ❌ |
| roles.manage | ✅ | ❌ | ❌ | ❌ | ❌ |

\* Catatan: `admin_gudang` tidak memiliki sales permission — penjualan dikelola `staff_penjualan` + `super_admin`. Ini sesuai seeder original.

---

## Endpoint × Permission Matrix (52 route)

| Method | Endpoint | Controller@Action | Permission | Login? |
|---|---|---|---|---|
| GET | /api/sanctum/csrf-cookie | Sanctum CsrfCookieController@show | — | Publik |
| POST | /api/auth/login | AuthController@login | — (throttle:auth 10/min) | Publik |
| GET | /api/auth/me | AuthController@me | — (login saja) | Ya |
| POST | /api/auth/logout | AuthController@logout | — (login saja) | Ya |
| GET | /api/dashboard/summary | DashboardController@summary | dashboard.view | Ya |
| GET | /api/dashboard/recent-transactions | DashboardController@recentTransactions | dashboard.view | Ya |
| GET | /api/dashboard/low-stock | DashboardController@lowStock | dashboard.view | Ya |
| GET | /api/products | ProductController@index | products.view | Ya |
| GET | /api/products/{product} | ProductController@show | products.view | Ya |
| POST | /api/products | ProductController@store | products.manage | Ya |
| PUT | /api/products/{product} | ProductController@update | products.manage | Ya |
| PATCH | /api/products/{product}/status | ProductController@setStatus | products.manage | Ya |
| GET | /api/categories | CategoryController@index | categories.manage | Ya |
| POST | /api/categories | CategoryController@store | categories.manage | Ya |
| PUT | /api/categories/{category} | CategoryController@update | categories.manage | Ya |
| GET | /api/units | UnitController@index | units.manage | Ya |
| POST | /api/units | UnitController@store | units.manage | Ya |
| PUT | /api/units/{unit} | UnitController@update | units.manage | Ya |
| GET | /api/suppliers | SupplierController@index | suppliers.view | Ya |
| POST | /api/suppliers | SupplierController@store | suppliers.manage | Ya |
| PUT | /api/suppliers/{supplier} | SupplierController@update | suppliers.manage | Ya |
| GET | /api/customers | CustomerController@index | customers.view | Ya |
| POST | /api/customers | CustomerController@store | customers.manage | Ya |
| PUT | /api/customers/{customer} | CustomerController@update | customers.manage | Ya |
| GET | /api/inventory/stock | StockController@index | inventory.view | Ya |
| GET | /api/inventory/movements | MovementController@index | inventory.view | Ya |
| GET | /api/inventory/adjustments | AdjustmentController@index | inventory.view | Ya |
| POST | /api/inventory/adjustments | AdjustmentController@store | inventory.adjust.request | Ya |
| POST | /api/inventory/adjustments/{adj}/approve | AdjustmentController@approve | inventory.adjust.approve | Ya |
| POST | /api/inventory/adjustments/{adj}/reject | AdjustmentController@reject | inventory.adjust.approve | Ya |
| GET | /api/purchases | PurchaseOrderController@index | purchases.view | Ya |
| GET | /api/purchases/{po} | PurchaseOrderController@show | purchases.view | Ya |
| POST | /api/purchases | PurchaseOrderController@store | purchases.manage | Ya |
| POST | /api/purchases/{po}/post | PurchaseOrderController@post | purchases.manage | Ya |
| POST | /api/purchases/{po}/receive | PurchaseOrderController@receive | purchases.manage | Ya |
| POST | /api/purchases/{po}/cancel | PurchaseOrderController@cancel | purchases.manage | Ya |
| GET | /api/sales | SalesOrderController@index | sales.view | Ya |
| GET | /api/sales/{so} | SalesOrderController@show | sales.view | Ya |
| POST | /api/sales | SalesOrderController@store | sales.manage | Ya |
| POST | /api/sales/{so}/post | SalesOrderController@post | sales.manage | Ya |
| POST | /api/sales/{so}/cancel | SalesOrderController@cancel | sales.manage | Ya |
| GET | /api/sales/{so}/invoice | SalesOrderController@invoice | sales.invoice | Ya |
| GET | /api/reports/stock | ReportController@stock | reports.view | Ya |
| GET | /api/reports/purchases | ReportController@purchases | reports.view | Ya |
| GET | /api/reports/sales | ReportController@sales | reports.view | Ya |
| GET | /api/reports/valuation | ReportController@valuation | reports.view | Ya |
| GET | /api/integrations/google-sheets/status | GoogleSheetsController@status | integrations.manage | Ya |
| POST | /api/integrations/google-sheets/sync | GoogleSheetsController@syncNow | integrations.manage | Ya |
| POST | /api/integrations/google-sheets/retry/{id} | GoogleSheetsController@retry | integrations.manage | Ya |
| GET | /api/users | UserController@index | users.manage | Ya |
| PATCH | /api/users/{user}/role | UserController@updateRole | users.manage | Ya |
| PATCH | /api/users/{user}/status | UserController@updateStatus | users.manage | Ya |

---

## Aturan Bisnis Tambahan (di-level controller/service)

| Aturan | Lokasi | Respons |
|---|---|---|
| Staff tidak bisa menyetujui adjustment sendiri | AdjustmentController approve/reject | 422 |
| Adjustment sudah diproses tidak bisa diproses ulang | AdjustmentController | 422 |
| Login di-throttle 10x/menit per IP+email | throttle:auth (routes/login.php) | 429 + Retry-After |
| Akun inactive tidak bisa login | AuthController | 422 |
| Sesi kedaluwarsa | auth:sanctum middleware | 401 |

---

## Aturan Verifikasi (dari requirement)

| Aturan | Status | Bukti test |
|---|---|---|
| Staff Gudang tidak bisa akses fungsi admin | ✅ | `test_staff_gudang_cannot_list_users`, `test_staff_gudang_cannot_create_categories` (403) |
| Staff Penjualan tidak bisa ubah data pembelian | ✅ | `test_staff_penjualan_cannot_access_purchases` (403) |
| Management read-only | ✅ | `test_management_cannot_create_anything`, `test_management_cannot_view_users` (403) |
| User tanpa permission → 403 | ✅ | Semua test authorization |
| User belum login → 401 | ✅ | `test_unauthenticated_requests_get_401` (18 endpoint) |
| Self-approval adjustment diblokir | ✅ | `test_adjustment_cannot_approve_twice_or_self` |
| Tidak ada endpoint terlewat | ✅ | 52 route diverifikasi via `route:list` + matriks di atas |
