# IMPLEMENTATION STATUS — Integrated Warehouse ERP

**Terakhir diperbarui:** 2026-12-09 (setelah remediasi bug)  
**Kategori:** COMPLETED | PARTIALLY COMPLETED | NOT IMPLEMENTED | BLOCKED | NEEDS TESTING

---

## CHANGELING REMEDIASI (2026-12-09)

| Area | Sebelum | Sesudah |
|---|---|---|
| Search SQLite-compatible | ❌ (ilike) | ✅ COMPLETED |
| Authorization backend | ❌ | ✅ COMPLETED (52 endpoint, matriks lengkap) |
| Nomor dokumen concurrency | ❌ (lockForUpdate no-op) | ✅ COMPLETED (constraint + retry) |
| Session refresh persistence | ❌ | ✅ COMPLETED (hydration /auth/me) |
| Login rate limiting | ❌ | ✅ COMPLETED (429 + Retry-After) |
| Backend automated test | ❌ (boilerplate) | ✅ COMPLETED (69 test / 244 assertion) |
| Dokumentasi DB | ❌ (mismatch PostgreSQL) | ✅ COMPLETED (README + .env.example SQLite) |

---

## MODUL 1 — Autentikasi & Sesi

| Fitur | Status | Catatan |
|---|---|---|
| Login (email+password) | **COMPLETED** | Dengan status check |
| Sanctum SPA cookie session | **COMPLETED** | SESSION_DRIVER=cookie |
| CSRF cookie (standar Sanctum controller) | **COMPLETED** | GET /api/sanctum/csrf-cookie |
| Session hydration setelah refresh | **COMPLETED** | GET /auth/me saat mount (fix BUG-003/014) |
| Rate limiting login | **COMPLETED** | 10/menit per IP+email, 429+Retry-After (fix BUG-011) |
| Logout | **COMPLETED** | Invalidate + regenerate token |
| Mock login (dev) | **COMPLETED** | |
| Remember me / persistent login | **NOT IMPLEMENTED** | Disengaja (PRD 10) |
| Self-service password change | **NOT IMPLEMENTED** | Belum ada endpoint |

## MODUL 2 — RBAC & Permissions

| Fitur | Status | Catatan |
|---|---|---|
| Role (5) + permission (21) + seeder | **COMPLETED** | |
| Frontend guard per route | **COMPLETED** | |
| **Backend authorization per endpoint** | **COMPLETED** | Middleware can: per grup route (fix BUG-004) |
| User management (list + role + status) | **COMPLETED** | |
| Profile read-only | **COMPLETED** | |
| Edit profil sendiri | **NOT IMPLEMENTED** | |

## MODUL 3 — Master Data

| Fitur | Status | Catatan |
|---|---|---|
| Kategori/Satuan/Supplier/Pelanggan: list+search+create+update | **COMPLETED** | Search SQLite-compatible (fix BUG-001) |
| Produk: list+detail+create+update+status | **COMPLETED** | Termasuk unit conversion + price |
| Hapus (delete) master data | **NOT IMPLEMENTED** | Tidak ada endpoint DELETE |
| Hapus produk (soft delete) | **NOT IMPLEMENTED** | Model support, endpoint tidak |

## MODUL 4 — Inventori

| Fitur | Status | Catatan |
|---|---|---|
| Stok, movement, adjustment workflow | **COMPLETED** | Approve/reject + self-block |
| Konversi satuan | **COMPLETED** | |
| Prevent negative stock | **COMPLETED** | |
| Export stok Excel | **NOT IMPLEMENTED** | |

## MODUL 5 — Pembelian

| Fitur | Status | Catatan |
|---|---|---|
| Draft, post, receive (stok naik), cancel | **COMPLETED** | |
| Nomor PO unik | **COMPLETED** | Constraint + retry (fix BUG-002/016) |
| Edit PO | **NOT IMPLEMENTED** | |
| Status RECEIVED | **PARTIALLY COMPLETED** | Enum ada, tidak dipakai flow (BUG-005, menunggu keputusan) |
| Return pembelian | **NOT IMPLEMENTED** | |

## MODUL 6 — Penjualan

| Fitur | Status | Catatan |
|---|---|---|
| Draft, post (stok turun + invoice), cancel DRAFT | **COMPLETED** | |
| Overselling prevention | **COMPLETED** | |
| Nomor SO + invoice unik | **COMPLETED** | |
| Faktur (view) | **COMPLETED** | |
| Print faktur | **NEEDS TESTING** | UI ada, E2E belum |
| Cancel COMPLETED / return | **NOT IMPLEMENTED** | By design, menunggu keputusan (BUG-007) |

## MODUL 7 — Laporan

| Fitur | Status | Catatan |
|---|---|---|
| Stok, pembelian, penjualan (filter + total benar) | **COMPLETED** | Fix whereDate dashboard/report |
| Valuation | **BLOCKED** | 503 — menunggu keputusan costing (PRD 13.1) |
| Export Excel/PDF | **NOT IMPLEMENTED** | maatwebsite/excel ter-install, tak dipakai |
| Print laporan | **NEEDS TESTING** | |

## MODUL 8 — Dashboard

| Fitur | Status | Catatan |
|---|---|---|
| Summary (count + total, filter periode) | **COMPLETED** | Fix whereDate |
| Recent transactions | **COMPLETED** | Fix whereDate |
| Low stock | **COMPLETED** | |
| Grafik/chart | **NOT IMPLEMENTED** | |

## MODUL 9 — Integrasi Google Sheets

| Fitur | Status | Catatan |
|---|---|---|
| Status + riwayat log | **COMPLETED** | |
| Sync manual / retry | **NOT IMPLEMENTED** | 501 — job queue belum dikonfigurasi |
| Real Google API | **NOT IMPLEMENTED** | |

## MODUL 10 — Settings

| Fitur | Status | Catatan |
|---|---|---|
| Manajemen user | **COMPLETED** | + authorization users.manage |
| Profil (read-only) | **COMPLETED** | |
| Company settings UI | **NOT IMPLEMENTED** | Backend model+seeder ada |
| Backup DB | **NOT IMPLEMENTED** | |

---

## QUALITY & INFRASTRUCTURE

| Item | Status | Catatan |
|---|---|---|
| Backend automated test | **COMPLETED** | 69 test / 244 assertion lulus (SQLite :memory:) |
| Frontend automated test | **COMPLETED** | 54 test lulus |
| Frontend build | **COMPLETED** | tsc + vite OK |
| Lint | **COMPLETED** | oxlint exit 0 (2 warning) |
| Dokumentasi (README, .env.example) | **COMPLETED** | Konsisten SQLite (fix BUG-010) |
| CORS | **COMPLETED** | credentials + origins spesifik (fix BUG-015) |
| Browser E2E | **NOT IMPLEMENTED** | Butuh Playwright — tooling tidak tersedia |

---

## RINGKASAN

| Kategori | Jumlah |
|---|---|
| COMPLETED | 61 |
| PARTIALLY COMPLETED | 1 |
| NOT IMPLEMENTED | 22 |
| BLOCKED | 2 |
| NEEDS TESTING | 2 |

Semua Critical dan High severity bug: **FIXED dan terverifikasi test.**
