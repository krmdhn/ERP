# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth.spec.ts >> Authentication >> inactive account shows blocked message
- Location: specs\auth.spec.ts:26:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: 200
Received: 422
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - complementary [ref=e4]:
    - generic [ref=e5]:
      - generic [ref=e12]:
        - paragraph [ref=e13]: ERP Gudang
        - paragraph [ref=e14]: Terintegrasi
      - navigation "Navigasi utama" [ref=e15]:
        - list [ref=e16]:
          - listitem [ref=e17]:
            - paragraph [ref=e18]: Utama
            - list [ref=e19]:
              - listitem [ref=e20]:
                - link "Dashboard" [ref=e21] [cursor=pointer]:
                  - /url: /dashboard
          - listitem [ref=e28]:
            - paragraph [ref=e29]: Master Data
            - list [ref=e30]:
              - listitem [ref=e31]:
                - link "Produk" [ref=e32] [cursor=pointer]:
                  - /url: /master/products
          - listitem [ref=e38]:
            - paragraph [ref=e39]: Inventory
            - list [ref=e40]:
              - listitem [ref=e41]:
                - link "Stok Barang" [ref=e42] [cursor=pointer]:
                  - /url: /inventory/stock
              - listitem [ref=e47]:
                - link "Kartu Stok" [ref=e48] [cursor=pointer]:
                  - /url: /inventory/movements
              - listitem [ref=e53]:
                - link "Penyesuaian Stok" [ref=e54] [cursor=pointer]:
                  - /url: /inventory/adjustments
          - listitem [ref=e59]:
            - paragraph [ref=e60]: Pembelian
            - list [ref=e61]:
              - listitem [ref=e62]:
                - link "Daftar Pembelian" [ref=e63] [cursor=pointer]:
                  - /url: /purchases
              - listitem [ref=e70]:
                - link "Tambah Pembelian" [ref=e71] [cursor=pointer]:
                  - /url: /purchases/new
          - listitem [ref=e76]:
            - paragraph [ref=e77]: Penjualan
            - list [ref=e78]:
              - listitem [ref=e79]:
                - link "Daftar Penjualan" [ref=e80] [cursor=pointer]:
                  - /url: /sales
              - listitem [ref=e85]:
                - link "Tambah Penjualan" [ref=e86] [cursor=pointer]:
                  - /url: /sales/new
          - listitem [ref=e91]:
            - paragraph [ref=e92]: Laporan
            - list [ref=e93]:
              - listitem [ref=e94]:
                - link "Laporan Stok" [ref=e95] [cursor=pointer]:
                  - /url: /reports/stock
              - listitem [ref=e99]:
                - link "Laporan Pembelian" [ref=e100] [cursor=pointer]:
                  - /url: /reports/purchases
              - listitem [ref=e104]:
                - link "Laporan Penjualan" [ref=e105] [cursor=pointer]:
                  - /url: /reports/sales
              - listitem [ref=e109]:
                - link "Nilai Persediaan" [ref=e110] [cursor=pointer]:
                  - /url: /reports/valuation
          - listitem [ref=e114]:
            - paragraph [ref=e115]: Pengaturan
            - list [ref=e116]:
              - listitem [ref=e117]:
                - link "Profil" [ref=e118] [cursor=pointer]:
                  - /url: /settings/profile
              - listitem [ref=e124]:
                - link "Pengguna dan Role" [ref=e125] [cursor=pointer]:
                  - /url: /settings/users
  - generic [ref=e132]:
    - banner [ref=e133]:
      - generic [ref=e134]:
        - generic [ref=e135]:
          - paragraph [ref=e136]: E2E Super Admin
          - paragraph [ref=e137]: Super Admin
        - generic [aria-hidden] [ref=e138]: ES
        - button "Keluar" [ref=e139] [cursor=pointer]
    - main [ref=e143]:
      - navigation "Breadcrumb" [ref=e144]:
        - list [ref=e145]:
          - listitem [ref=e146]:
            - link "Beranda" [ref=e147] [cursor=pointer]:
              - /url: /dashboard
          - listitem [aria-hidden] [ref=e148]
          - listitem [ref=e151]: Dashboard
      - generic [ref=e152]:
        - heading "Dashboard" [level=1] [ref=e154]
        - generic [ref=e155]:
          - button "Hari Ini" [ref=e157] [cursor=pointer]
          - button "7 Hari Terakhir" [ref=e158] [cursor=pointer]
          - button "30 Hari Terakhir" [ref=e159] [cursor=pointer]
          - button "Rentang Khusus" [ref=e160] [cursor=pointer]
        - status [ref=e162]:
          - generic [ref=e164]: Memuat data dashboard
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test'
  2   | import { E2E_USERS } from '../fixtures/users'
  3   | import { loginAs } from '../fixtures/helpers'
  4   | 
  5   | const FE  = 'http://localhost:5173'
  6   | const API = 'http://localhost:8001'
  7   | 
  8   | test.describe('Authentication', () => {
  9   | 
  10  |   test('valid login redirects to dashboard', async ({ page }) => {
  11  |     await loginAs(page, E2E_USERS.superAdmin)
  12  |     await expect(page).toHaveURL(`${FE}/dashboard`)
  13  |     await expect(page.getByText(E2E_USERS.superAdmin.name)).toBeVisible()
  14  |   })
  15  | 
  16  |   test('invalid credentials show error', async ({ page }) => {
  17  |     await page.goto(`${FE}/login`)
  18  |     await page.locator('input[name="email"]').fill('wrong@test.com')
  19  |     await page.locator('input[name="password"]').fill('wrongpassword')
  20  |     await page.getByRole('button', { name: /masuk/i }).click()
  21  | 
  22  |     await expect(page).toHaveURL(`${FE}/login`)
  23  |     await expect(page.getByText(/salah|invalid|error/i)).toBeVisible({ timeout: 8_000 })
  24  |   })
  25  | 
  26  |   test('inactive account shows blocked message', async ({ page }) => {
  27  |     // Login as super_admin first (uses page cookies)
  28  |     await loginAs(page, E2E_USERS.superAdmin)
  29  | 
  30  |     // Find staffGudang user ID via API (same page context = same cookie session)
  31  |     const usersRes = await page.request.get(`${API}/api/users`)
> 32  |     expect(usersRes.status()).toBe(200)
      |                               ^ Error: expect(received).toBe(expected) // Object.is equality
  33  |     const usersBody = await usersRes.json()
  34  |     const users = usersBody.items as Array<{ id: number; email: string }> | undefined
  35  |     if (!users?.length) { test.skip(); return }
  36  |     const staffUser = users.find((u) => u.email === E2E_USERS.staffGudang.email)
  37  |     if (!staffUser) { test.skip(); return }
  38  | 
  39  |     // Deactivate staffGudang
  40  |     await page.request.patch(`${API}/api/users/${staffUser.id}/status`, {
  41  |       data: { status: 'inactive' },
  42  |     })
  43  | 
  44  |     // Open fresh page (no session) and try to login as deactivated user
  45  |     const freshPage = await page.context().newPage()
  46  |     await freshPage.goto(`${FE}/login`)
  47  |     await freshPage.locator('input[name="email"]').fill(E2E_USERS.staffGudang.email)
  48  |     await freshPage.locator('input[name="password"]').fill(E2E_USERS.staffGudang.password)
  49  |     await freshPage.getByRole('button', { name: /masuk/i }).click()
  50  |     await expect(freshPage.getByText(/tidak aktif/i)).toBeVisible({ timeout: 8_000 })
  51  |     await freshPage.close()
  52  | 
  53  |     // Restore staffGudang
  54  |     await page.request.patch(`${API}/api/users/${staffUser.id}/status`, {
  55  |       data: { status: 'active' },
  56  |     })
  57  |   })
  58  | 
  59  |   test('unauthenticated access to protected page redirects to login', async ({ page }) => {
  60  |     // Fresh page context — no prior login
  61  |     await page.goto(`${FE}/dashboard`)
  62  |     await expect(page).toHaveURL(/login/, { timeout: 8_000 })
  63  |   })
  64  | 
  65  |   test('unauthenticated API request returns 401', async ({ page }) => {
  66  |     // Use a brand-new browser context with no cookies
  67  |     // Must include Accept: application/json so Laravel returns 401 not redirect
  68  |     const freshCtx  = await page.context().browser()!.newContext({
  69  |       extraHTTPHeaders: { 'Accept': 'application/json' },
  70  |     })
  71  |     const freshPage = await freshCtx.newPage()
  72  |     const res = await freshPage.request.get(`${API}/api/products`, {
  73  |       headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
  74  |     })
  75  |     // 401 = Unauthenticated (not logged in)
  76  |     // The auth:sanctum middleware returns 401 when request expects JSON
  77  |     expect(res.status()).toBe(401)
  78  |     await freshCtx.close()
  79  |   })
  80  | 
  81  |   test('refresh browser keeps session active', async ({ page }) => {
  82  |     await loginAs(page, E2E_USERS.adminGudang)
  83  |     await page.reload()
  84  |     await page.waitForLoadState('networkidle')
  85  |     // Must stay on dashboard (hydration from /auth/me)
  86  |     await expect(page).not.toHaveURL(/login/)
  87  |     await expect(page.getByText(E2E_USERS.adminGudang.name)).toBeVisible({ timeout: 10_000 })
  88  |   })
  89  | 
  90  |   test('navigate between pages without losing session', async ({ page }) => {
  91  |     await loginAs(page, E2E_USERS.adminGudang)
  92  | 
  93  |     for (const path of ['/master/products', '/purchases', '/reports/stock']) {
  94  |       await page.goto(`${FE}${path}`)
  95  |       await page.waitForLoadState('networkidle')
  96  |       await expect(page).not.toHaveURL(/login/)
  97  |     }
  98  |   })
  99  | 
  100 |   test('logout clears session', async ({ page }) => {
  101 |     await loginAs(page, E2E_USERS.adminGudang)
  102 |     // Logout via API (same cookie session)
  103 |     await page.request.post(`${API}/api/auth/logout`)
  104 |     // Navigate to protected page — must redirect to login
  105 |     await page.goto(`${FE}/dashboard`)
  106 |     await expect(page).toHaveURL(/login/, { timeout: 8_000 })
  107 |   })
  108 | 
  109 |   test('login rate limiting returns 429 after 10 attempts', async ({ page }) => {
  110 |     // Use fresh context to avoid interfering with other tests' sessions
  111 |     const freshCtx  = await page.context().browser()!.newContext()
  112 |     const freshPage = await freshCtx.newPage()
  113 |     await freshPage.request.get(`${API}/api/sanctum/csrf-cookie`)
  114 | 
  115 |     let lastStatus = 0
  116 |     for (let i = 0; i < 11; i++) {
  117 |       const res = await freshPage.request.post(`${API}/api/auth/login`, {
  118 |         data: { email: 'ratelimit@e2e.test', password: `wrong-${i}` },
  119 |       })
  120 |       lastStatus = res.status()
  121 |     }
  122 |     expect(lastStatus).toBe(429)
  123 |     await freshCtx.close()
  124 |   })
  125 | 
  126 | })
  127 | 
```