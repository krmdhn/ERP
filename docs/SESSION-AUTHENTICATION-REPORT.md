# SESSION & AUTHENTICATION REPORT — BUG-003/011/014 Remediation

**Status:** FIXED

---

## BUG-003/014 — Session Persistence Setelah Page Refresh

### Root Cause

`AuthContext` menyimpan sesi hanya di `useState` (in-memory). Saat browser refresh:
1. React state ter-reset → `session = null`
2. `RequireAuth` langsung redirect ke `/login`
3. Cookie Sanctum sebenarnya masih valid — user dipaksa login ulang

### Perubahan

**Frontend:**

| File | Perubahan |
|---|---|
| `AuthContext.tsx` | `useEffect` mount: panggil `GET /api/auth/me` (mode API saja; mock skip). 200 → set session; 401 → session null; network error → pesan error. State baru: `isHydrated`, `clearError` |
| `RequireAuth.tsx` | Menunggu `isHydrated` + `isAuthenticating` selesai sebelum redirect. Selama hydration: tampilkan spinner loading. Tidak lagi menganggap user logout sebelum request selesai |

**Backend audit:**

| Item | Nilai | Status |
|---|---|---|
| CSRF cookie endpoint | `GET /api/sanctum/csrf-cookie` → Sanctum `CsrfCookieController@show` (standar, bukan closure custom) | ✅ |
| `SANCTUM_STATEFUL_DOMAINS` | `localhost:5173,localhost:3000,localhost` | ✅ |
| `SESSION_DRIVER` | `cookie` | ✅ |
| CORS | `supports_credentials: true`, origins spesifik (bukan `*`) | ✅ |
| Login → session valid | `Auth::attempt` + status check + `session()->regenerate()` (jika session tersedia) | ✅ |
| Logout → session hapus | `guard('web')->logout()` + `invalidate()` + `regenerateToken()` (jika session tersedia) | ✅ |
| Session crash fix | `$request->hasSession()` guard — API request tanpa session tidak lagi crash "Session store not set" | ✅ |

### Hasil yang diharapkan (tercapai via design + test):

- Refresh browser **tidak** mengeluarkan user selama cookie valid — frontend rehydrate via `/auth/me`.
- Tidak ada localStorage sebagai pengganti cookie (tetap in-memory state + cookie).

---

## BUG-011 — Login Rate Limiting

### Root Cause

`POST /api/auth/login` tanpa throttle middleware — rentan brute-force.

### Perubahan

| File | Perubahan |
|---|---|
| `routes/login.php` (baru) | Route login dengan `throttle:auth`, **di luar** group `api` (menghindari stacked throttle header yang meniadakan `Retry-After`) |
| `routes/api.php` | Login route dipindah keluar |
| `RouteServiceProvider.php` | `RateLimiter::for('auth')`: 10 percobaan/menit per kombinasi `ip|email` (email dinormalisasi lowercase). Tidak ada permanent lockout |
| `Handler.php` | Header exception (`Retry-After`, `X-RateLimit-*`) diteruskan ke response 429 |

### Properti keamanan

| Properti | Status |
|---|---|
| HTTP 429 setelah 10 gagal/menit (IP+email) | ✅ (test verifikasi) |
| `Retry-After` header | ✅ (58 detik terukur) |
| Tidak membocor keberadaan akun (email ghost = 422 sama seperti password salah) | ✅ |
| Email berbeda tidak mewarsi limit email lain | ✅ |
| Tidak ada permanent lockout (serangan DoS akun orang lain tidak mungkin) | ✅ |

---

## Test Coverage

| Test | Hasil |
|---|---|
| Login valid → 200 + data user | ✅ |
| Login password salah → 422 | ✅ |
| Login akun inactive → 422 | ✅ |
| Validasi input (email/password required) → 422 | ✅ |
| `/auth/me` tanpa login → 401 | ✅ |
| `/auth/me` dengan login → data user | ✅ |
| CSRF cookie endpoint → 204 | ✅ |
| Unauthenticated API → 401 (18 endpoint) | ✅ |
| Rate limit 429 setelah 10 attempt | ✅ |
| Retry-After header | ✅ |
| Rate limit tidak bocorkan keberadaan akun | ✅ |
| Email lain tidak terblokir | ✅ |
