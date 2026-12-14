import { test, expect } from '@playwright/test'
import { E2E_USERS } from '../fixtures/users'
import { loginAs } from '../fixtures/helpers'

const FE  = 'http://localhost:5173'
const API = 'http://localhost:8001'

test.describe('Authentication', () => {

  test('valid login redirects to dashboard', async ({ page }) => {
    await loginAs(page, E2E_USERS.superAdmin)
    await expect(page).toHaveURL(`${FE}/dashboard`)
    await expect(page.getByText(E2E_USERS.superAdmin.name)).toBeVisible()
  })

  test('invalid credentials show error', async ({ page }) => {
    await page.goto(`${FE}/login`)
    await page.locator('input[name="email"]').fill('wrong@test.com')
    await page.locator('input[name="password"]').fill('wrongpassword')
    await page.getByRole('button', { name: /masuk/i }).click()

    await expect(page).toHaveURL(`${FE}/login`)
    await expect(page.getByText(/salah|invalid|error/i)).toBeVisible({ timeout: 8_000 })
  })

  test('inactive account shows blocked message', async ({ page }) => {
    // Login as super_admin first (uses page cookies)
    await loginAs(page, E2E_USERS.superAdmin)

    // Find staffGudang user ID via API (same page context = same cookie session)
    const usersRes = await page.request.get(`${API}/api/users`)
    expect(usersRes.status()).toBe(200)
    const usersBody = await usersRes.json()
    const users = usersBody.items as Array<{ id: number; email: string }> | undefined
    if (!users?.length) { test.skip(); return }
    const staffUser = users.find((u) => u.email === E2E_USERS.staffGudang.email)
    if (!staffUser) { test.skip(); return }

    // Deactivate staffGudang
    await page.request.patch(`${API}/api/users/${staffUser.id}/status`, {
      data: { status: 'inactive' },
    })

    // Open fresh page (no session) and try to login as deactivated user
    const freshPage = await page.context().newPage()
    await freshPage.goto(`${FE}/login`)
    await freshPage.locator('input[name="email"]').fill(E2E_USERS.staffGudang.email)
    await freshPage.locator('input[name="password"]').fill(E2E_USERS.staffGudang.password)
    await freshPage.getByRole('button', { name: /masuk/i }).click()
    await expect(freshPage.getByText(/tidak aktif/i)).toBeVisible({ timeout: 8_000 })
    await freshPage.close()

    // Restore staffGudang
    await page.request.patch(`${API}/api/users/${staffUser.id}/status`, {
      data: { status: 'active' },
    })
  })

  test('unauthenticated access to protected page redirects to login', async ({ page }) => {
    // Fresh page context — no prior login
    await page.goto(`${FE}/dashboard`)
    await expect(page).toHaveURL(/login/, { timeout: 8_000 })
  })

  test('unauthenticated API request returns 401', async ({ page }) => {
    // Use a brand-new browser context with no cookies
    // Must include Accept: application/json so Laravel returns 401 not redirect
    const freshCtx  = await page.context().browser()!.newContext({
      extraHTTPHeaders: { 'Accept': 'application/json' },
    })
    const freshPage = await freshCtx.newPage()
    const res = await freshPage.request.get(`${API}/api/products`, {
      headers: { 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
    })
    // 401 = Unauthenticated (not logged in)
    // The auth:sanctum middleware returns 401 when request expects JSON
    expect(res.status()).toBe(401)
    await freshCtx.close()
  })

  test('refresh browser keeps session active', async ({ page }) => {
    await loginAs(page, E2E_USERS.adminGudang)
    await page.reload()
    await page.waitForLoadState('networkidle')
    // Must stay on dashboard (hydration from /auth/me)
    await expect(page).not.toHaveURL(/login/)
    await expect(page.getByText(E2E_USERS.adminGudang.name)).toBeVisible({ timeout: 10_000 })
  })

  test('navigate between pages without losing session', async ({ page }) => {
    await loginAs(page, E2E_USERS.adminGudang)

    for (const path of ['/master/products', '/purchases', '/reports/stock']) {
      await page.goto(`${FE}${path}`)
      await page.waitForLoadState('networkidle')
      await expect(page).not.toHaveURL(/login/)
    }
  })

  test('logout clears session', async ({ page }) => {
    await loginAs(page, E2E_USERS.adminGudang)
    // Logout via API (same cookie session)
    await page.request.post(`${API}/api/auth/logout`)
    // Navigate to protected page — must redirect to login
    await page.goto(`${FE}/dashboard`)
    await expect(page).toHaveURL(/login/, { timeout: 8_000 })
  })

  test('login rate limiting returns 429 after 10 attempts', async ({ page }) => {
    // Use fresh context to avoid interfering with other tests' sessions
    const freshCtx  = await page.context().browser()!.newContext()
    const freshPage = await freshCtx.newPage()
    await freshPage.request.get(`${API}/api/sanctum/csrf-cookie`)

    let lastStatus = 0
    for (let i = 0; i < 11; i++) {
      const res = await freshPage.request.post(`${API}/api/auth/login`, {
        data: { email: 'ratelimit@e2e.test', password: `wrong-${i}` },
      })
      lastStatus = res.status()
    }
    expect(lastStatus).toBe(429)
    await freshCtx.close()
  })

})
