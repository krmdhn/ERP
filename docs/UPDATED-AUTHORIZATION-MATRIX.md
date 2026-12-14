# UPDATED AUTHORIZATION MATRIX

**Versi:** 2.0  
**Tanggal:** 2026-12-09  
**Perubahan dari v1.0:** Tambah `categories.view` dan `units.view` (task §4)

---

## Perubahan dari v1.0

| Permission | Perubahan | Alasan |
|---|---|---|
| `categories.view` | **BARU** | Staff gudang dan staff penjualan butuh baca kategori untuk filter produk dan form transaksi |
| `categories.manage` | Tetap | Hanya admin_gudang dan super_admin yang boleh ubah kategori |
| `units.view` | **BARU** | Staff gudang dan staff penjualan butuh baca satuan untuk form transaksi (pilih satuan saat buat SO/PO) |
| `units.manage` | Tetap | Hanya admin_gudang dan super_admin yang boleh ubah satuan |
| `customers.manage` | **Ditambah ke staff_penjualan** | Staff penjualan perlu tambah/edit pelanggan untuk operasional penjualan |

---

## Permission → Role Matrix (v2.0)

| Permission | super_admin | admin_gudang | staff_gudang | staff_penjualan | management |
|---|:---:|:---:|:---:|:---:|:---:|
| dashboard.view | ✅ | ✅ | ✅ | ✅ | ✅ |
| users.manage | ✅ | ❌ | ❌ | ❌ | ❌ |
| products.view | ✅ | ✅ | ✅ | ✅ | ✅ |
| products.manage | ✅ | ✅ | ❌ | ❌ | ❌ |
| **categories.view** | ✅ | ✅ | ✅ | ✅ | ✅ |
| categories.manage | ✅ | ✅ | ❌ | ❌ | ❌ |
| **units.view** | ✅ | ✅ | ✅ | ✅ | ✅ |
| units.manage | ✅ | ✅ | ❌ | ❌ | ❌ |
| suppliers.view | ✅ | ✅ | ✅ | ❌ | ✅ |
| suppliers.manage | ✅ | ✅ | ❌ | ❌ | ❌ |
| customers.view | ✅ | ✅ | ❌ | ✅ | ✅ |
| **customers.manage** | ✅ | ❌ | ❌ | ✅ | ❌ |
| inventory.view | ✅ | ✅ | ✅ | ✅ | ✅ |
| inventory.adjust.request | ✅ | ❌ | ✅ | ❌ | ❌ |
| inventory.adjust.approve | ✅ | ✅ | ❌ | ❌ | ❌ |
| purchases.view | ✅ | ✅ | ✅ | ❌ | ✅ |
| purchases.manage | ✅ | ✅ | ❌ | ❌ | ❌ |
| sales.view | ✅ | ❌ | ❌ | ✅ | ✅ |
| sales.manage | ✅ | ❌ | ❌ | ✅ | ❌ |
| sales.invoice | ✅ | ❌ | ❌ | ✅ | ❌ |
| reports.view | ✅ | ✅ | ❌ | ❌ | ✅ |
| integrations.manage | ✅ | ❌ | ❌ | ❌ | ❌ |

---

## Endpoint × Permission Matrix (53 route)

| Method | Endpoint | Permission | Login? |
|---|---|---|---|
| GET | /api/sanctum/csrf-cookie | — | Publik |
| POST | /api/auth/login | — (throttle:auth 10/min) | Publik |
| GET | /api/auth/me | — (login saja) | Ya |
| POST | /api/auth/logout | — (login saja) | Ya |
| GET | /api/dashboard/summary | dashboard.view | Ya |
| GET | /api/dashboard/recent-transactions | dashboard.view | Ya |
| GET | /api/dashboard/low-stock | dashboard.view | Ya |
| GET | /api/products | products.view | Ya |
| GET | /api/products/{id} | products.view | Ya |
| POST | /api/products | products.manage | Ya |
| PUT | /api/products/{id} | products.manage | Ya |
| PATCH | /api/products/{id}/status | products.manage | Ya |
| **GET** | **/api/categories** | **categories.view** | Ya |
| POST | /api/categories | categories.manage | Ya |
| PUT | /api/categories/{id} | categories.manage | Ya |
| **GET** | **/api/units** | **units.view** | Ya |
| POST | /api/units | units.manage | Ya |
| PUT | /api/units/{id} | units.manage | Ya |
| GET | /api/suppliers | suppliers.view | Ya |
| POST | /api/suppliers | suppliers.manage | Ya |
| PUT | /api/suppliers/{id} | suppliers.manage | Ya |
| GET | /api/customers | customers.view | Ya |
| POST | /api/customers | customers.manage | Ya |
| PUT | /api/customers/{id} | customers.manage | Ya |
| GET | /api/inventory/stock | inventory.view | Ya |
| GET | /api/inventory/movements | inventory.view | Ya |
| GET | /api/inventory/adjustments | inventory.view | Ya |
| POST | /api/inventory/adjustments | inventory.adjust.request | Ya |
| POST | /api/inventory/adjustments/{id}/approve | inventory.adjust.approve | Ya |
| POST | /api/inventory/adjustments/{id}/reject | inventory.adjust.approve | Ya |
| GET | /api/purchases | purchases.view | Ya |
| GET | /api/purchases/{id} | purchases.view | Ya |
| POST | /api/purchases | purchases.manage | Ya |
| POST | /api/purchases/{id}/post | purchases.manage | Ya |
| POST | /api/purchases/{id}/receive | purchases.manage | Ya |
| POST | /api/purchases/{id}/cancel | purchases.manage | Ya |
| GET | /api/sales | sales.view | Ya |
| GET | /api/sales/{id} | sales.view | Ya |
| POST | /api/sales | sales.manage | Ya |
| POST | /api/sales/{id}/post | sales.manage | Ya |
| POST | /api/sales/{id}/cancel | sales.manage | Ya |
| GET | /api/sales/{id}/invoice | sales.invoice | Ya |
| GET | /api/reports/stock | reports.view | Ya |
| GET | /api/reports/purchases | reports.view | Ya |
| GET | /api/reports/sales | reports.view | Ya |
| GET | /api/reports/valuation | reports.view | Ya |
| GET | /api/integrations/google-sheets/status | integrations.manage | Ya |
| POST | /api/integrations/google-sheets/sync | integrations.manage | Ya |
| POST | /api/integrations/google-sheets/retry/{id} | integrations.manage | Ya |
| GET | /api/users | users.manage | Ya |
| PATCH | /api/users/{id}/role | users.manage | Ya |
| PATCH | /api/users/{id}/status | users.manage | Ya |

---

## Test Coverage (ReadPermissionTest — 16 tests)

| Test | Hasil |
|---|---|
| staff_gudang can read categories | ✅ 200 |
| staff_penjualan can read categories | ✅ 200 |
| management can read categories | ✅ 200 |
| staff_gudang cannot create categories | ✅ 403 |
| staff_penjualan cannot create categories | ✅ 403 |
| management cannot create categories | ✅ 403 |
| admin_gudang can create categories | ✅ 201 |
| staff_gudang can read units | ✅ 200 |
| staff_penjualan can read units | ✅ 200 |
| management can read units | ✅ 200 |
| staff_gudang cannot create units | ✅ 403 |
| staff_penjualan cannot create units | ✅ 403 |
| management cannot create units | ✅ 403 |
| admin_gudang can create units | ✅ 201 |
| unauthenticated cannot read categories | ✅ 401 |
| unauthenticated cannot read units | ✅ 401 |
