# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auth.spec.ts >> Authentication >> invalid credentials show error
- Location: specs\auth.spec.ts:16:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText(/salah|invalid|error/i)
Expected: visible
Timeout: 8000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText(/salah|invalid|error/i) with timeout 8000ms
  - waiting for getByText(/salah|invalid|error/i)

```

```yaml
- main:
  - heading "ERP Gudang Terintegrasi" [level=1]
  - paragraph: Masuk untuk mengelola gudang Anda.
  - text: Email (wajib)
  - textbox "Email (wajib)":
    - /placeholder: nama@perusahaan.co.id
    - text: wrong@test.com
  - text: Kata Sandi (wajib)
  - textbox "Kata Sandi (wajib)":
    - /placeholder: ••••••••
    - text: wrongpassword
  - button "Tampilkan kata sandi"
  - alert: Data yang dikirim tidak valid. Periksa kembali isian form.
  - button "Masuk"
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
> 23  |     await expect(page.getByText(/salah|invalid|error/i)).toBeVisible({ timeout: 8_000 })
      |                                                          ^ Error: expect(locator).toBeVisible() failed
  24  |   })
  25  | 
  26  |   test('inactive account shows blocked message', async ({ page }) => {
  27  |     // Login as super_admin first (uses page cookies)
  28  |     await loginAs(page, E2E_USERS.superAdmin)
  29  | 
  30  |     // Find staffGudang user ID via API (same page context = same cookie session)
  31  |     const usersRes = await page.request.get(`${API}/api/users`)
  32  |     expect(usersRes.status()).toBe(200)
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
```