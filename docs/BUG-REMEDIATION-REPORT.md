# BUG REMEDIATION REPORT — Integrated Warehouse ERP

**Tanggal:** 2026-12-09  
**Basis:** docs/BUG-AND-ISSUE-REPORT.md (16 bug)  
**Database backup:** `backend/database/erp_warehouse.sqlite.bak-20261209-144352`

---

## Ringkasan Status

| Bug | Severity | Status |
|---|---|---|
| BUG-001 ilike/SQLite | 🔴 Critical | **FIXED** |
| BUG-002 lockForUpdate SQLite | 🟠 High | **FIXED** |
| BUG-003 session refresh | 🟠 High | **FIXED** |
| BUG-004 authorization | 🔴 Critical | **FIXED** |
| BUG-005 RECEIVED unused | 🟡 Medium | NOT FIXED (diluar scope — business decision) |
| BUG-006 cast updated_at | 🟢 Low | NOT FIXED (kosmetik, tanpa dampak fungsional) |
| BUG-007 sales cancel DRAFT-only | 🟡 Medium | NOT FIXED (by design per PRD — butuh persetujuan untuk reverse) |
| BUG-008 excel unused | 🟢 Low | NOT FIXED (tidak berdampak runtime) |
| BUG-009 wildcard spatie | 🟡 Medium | NOT FIXED (ter-install 6.x efektif via lock; pin eksplisit tertunda agar tidak trigger composer update besar) |
| BUG-010 dokumentasi mismatch | 🟡 Medium | **FIXED** |
| BUG-011 rate limiting | 🟠 High | **FIXED** |
| BUG-012 backend test | 🟠 High | **FIXED** |
| BUG-013 ProductsPage besar | 🟢 Low | NOT FIXED (keputusan arsitektur disengaja) |
| BUG-014 session hydration | 🟠 High | **FIXED** (satu fix dengan BUG-003) |
| BUG-015 CORS unverified | 🟡 Medium | **FIXED** (terverifikasi benar: credentials + origins spesifik) |
| BUG-016 nomor race | 🟡 Medium | **FIXED** (satu fix dengan BUG-002) |

**Semua Critical dan High: FIXED.** Medium/Low tersisa sengaja (perlu keputusan bisnis atau tanpa dampak fungsional).

---

## Detail per Bug

### BUG-001 — FIXED

- **Root cause:** `ilike` (operator PostgreSQL) dipakai di 11 controller; SQLite tidak mengenal.
- **File:** 11 controller (daftar di SQLITE-COMPATIBILITY-REPORT.md).
- **Perubahan:** ganti ke `whereRaw('LOWER(col) LIKE ?', [binding])` — parameter binding, case-insensitive.
- **Test:** search per entitas, SKU, nama, input kosong, karakter khusus (`%'`, `--`, `_`) — semua lulus.
- **Hasil actual:** `Select-String ilike` = 0. 69 test lulus.

### BUG-002 + BUG-016 — FIXED

- **Root cause:** `lockForUpdate()` diabaikan SQLite; `count()+1` rentan duplikasi.
- **File:** `NumberGeneratorService.php`, `InventoryService.php`, `PurchaseService.php`, `SalesService.php`.
- **Perubahan:** hapus lockForUpdate; nomor via count (dengan `withTrashed()` agar tidak reuse nomor); unique constraint DB jadi arbiter; `withRetry()` (max 10, backoff) saat `UniqueConstraintViolationException`. Format nomor tidak berubah.
- **Test:** sequential number, duplicate submission, constraint violation, rollback.
- **Hasil actual:** PO-0001/0002 unik; 2 submit simultan → 2 nomor beda.

### BUG-003 + BUG-014 — FIXED

- **Root cause:** sesi in-memory; refresh = logout paksa.
- **File:** frontend `AuthContext.tsx`, `RequireAuth.tsx`.
- **Perubahan:** hydrate via `GET /api/auth/me` saat mount; `isHydrated` guard; spinner selama hydration; network error handling.
- **Test:** AuthTest (me/login/CSRF/401) + flow verifikasi.
- **Hasil actual:** build sukses; hydration aktif; redirect hanya setelah request selesai.

### BUG-004 — FIXED

- **Root cause:** semua endpoint hanya `auth:sanctum` — tanpa cek permission.
- **File:** `routes/api.php` (rewrite penuh), `routes/login.php` (baru), `RouteServiceProvider.php`.
- **Perubahan:** middleware `can:{permission}` per grup route; matriks lengkap 52 endpoint di AUTHORIZATION-MATRIX.md; login route terpisah (throttle).
- **Test:** 19 test authorization (staff/admin/management/unauthenticated).
- **Hasil actual:** staff_gudang 403 di users, staff_penjualan 403 di purchases, management 403 semua POST, 401 unauthenticated 18 endpoint.

### BUG-010 — FIXED

- **File:** `backend/README.md` (rewrite — SQLite, dev/test/prod dipisah), `backend/.env.example` (SQLite + Sanctum + company settings).
- **Perubahan:** instruksi PostgreSQL dihapus; referensi `SETUP_POSTGRESQL.md` dihilangkan; referensi `../erp` diperbaiki ke `../frontend`.

### BUG-011 — FIXED

- **File:** `routes/login.php`, `RouteServiceProvider.php`, `Handler.php`.
- **Perubahan:** `throttle:auth` (10/menit per IP+email); header exception diteruskan.
- **Test:** 429 + Retry-After (58s), non-leak, isolasi email.
- **Hasil actual:** 11th attempt = 429 dengan `Retry-After: 58`.

### BUG-012 — FIXED

- **File:** 8 test baru + trait fixture; `phpunit.xml` (SQLite :memory:); hapus boilerplate.
- **Perubahan:** 69 test bermakna (auth, rate limit, authorization, CRUD, inventory, purchasing, sales, integrity, reporting).
- **Hasil actual:** OK (69 tests, 244 assertions) — lihat BACKEND-TEST-REPORT.md.

### Bug tambahan ditemukan & diperbaiki saat remediasi

| Bug | Perbaikan |
|---|---|
| `whereBetween('date')` tidak match kolom date tersimpan `'Y-m-d 00:00:00'` — dashboard summary/recent selalu 0 | `DashboardController` pakai `whereDate()` |
| `AuthController` crash "Session store not set" pada request tanpa session | guard `$request->hasSession()` |
| Frontend service test memanggil API adapter (useMock false di vitest) | `vitest.config.ts` set `VITE_USE_MOCK=true` |
| Stacked throttle header meniadakan Retry-After | login route di luar group api |

---

## Final Validation

| Check | Hasil |
|---|---|
| `php artisan route:list` | 52 route, semua terdaftar dengan middleware benar |
| `php artisan test` / phpunit | **69/69 lulus** |
| `php artisan migrate:status` | 11 migration Ran, tidak ada pending |
| `npm test` (frontend) | **54/54 lulus** |
| `npm run lint` | exit 0 (2 warning non-blocking) |
| `npm run build` | sukses (tsc + vite) |
| Tidak ada ilike tersisa | ✅ |
| Semua endpoint ber-authorization | ✅ (matriks 52 endpoint) |
| Nomor dokumen unik | ✅ (constraint + retry, format tetap) |
| Refresh tidak logout | ✅ (hydration /auth/me) |
| Rate limiting aktif | ✅ (429 + Retry-After) |
| Dokumentasi konsisten | ✅ (README SQLite, .env.example SQLite) |
| Fitur frontend tidak rusak | ✅ (54 test + build + lint lulus) |

---

## Batasan & Rekomendasi Lanjutan

1. **Browser-level E2E** (login → transaksi → refresh) belum dijalankan — tooling Playwright tidak tersedia di environment. Disarankan tambahkan setelah remediation disetujui.
2. **BUG-007** (cancel COMPLETED sales / return) butuh keputusan bisnis — implementasi return penjualan akan menyentuh stok dan invoice.
3. **BUG-005** (`RECEIVED` status) — pilih hapus enum atau implementasi 2-langkah, tergantung keputusan flow penerimaan.
4. **Pin versi** `spatie/laravel-permission` eksplisit saat window maintenance berikutnya.
5. Hapus `maatwebsite/excel` atau implementasikan export (BUG-008) saat fitur export dijadwalkan.
