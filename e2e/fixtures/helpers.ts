import { type Page, expect } from '@playwright/test'
import type { E2EUser } from './users'

const API = 'http://localhost:8001'
const FE  = 'http://localhost:5173'

/** Login through the UI form and wait for dashboard. */
export async function loginAs(page: Page, user: E2EUser): Promise<void> {
  await page.goto(`${FE}/login`)
  // Use name attribute selectors — more reliable than label text matching
  await page.locator('input[name="email"]').fill(user.email)
  await page.locator('input[name="password"]').fill(user.password)
  await page.getByRole('button', { name: /masuk/i }).click()
  await page.waitForURL(`${FE}/dashboard`, { timeout: 15_000 })
  await expect(page.getByText(user.name)).toBeVisible({ timeout: 8_000 })
}

/** Login directly via API (faster — skips UI for auth setup in non-auth tests). */
export async function loginViaApi(page: Page, user: E2EUser): Promise<void> {
  // Get CSRF cookie first (Sanctum SPA requirement)
  await page.request.get(`${API}/api/sanctum/csrf-cookie`)

  const res = await page.request.post(`${API}/api/auth/login`, {
    data: { email: user.email, password: user.password },
  })
  expect(res.status()).toBe(200)

  // Navigate to frontend so session cookie is shared
  await page.goto(`${FE}/dashboard`, { waitUntil: 'networkidle' })
}

/** Logout via UI. */
export async function logout(page: Page): Promise<void> {
  // Click user menu then logout button
  const userMenu = page.getByRole('button', { name: /profil|logout|keluar/i }).first()
  if (await userMenu.isVisible()) {
    await userMenu.click()
    await page.getByRole('button', { name: /keluar|logout/i }).click()
  }
  await page.waitForURL(`${FE}/login`, { timeout: 5_000 })
}

/** Make an authenticated API request and return parsed JSON. */
export async function apiGet(page: Page, path: string): Promise<unknown> {
  const res = await page.request.get(`${API}/api${path}`)
  expect(res.status()).toBe(200)
  return res.json()
}

export async function apiPost(page: Page, path: string, data: object): Promise<unknown> {
  const res = await page.request.post(`${API}/api${path}`, { data })
  return { status: res.status(), body: await res.json() }
}

/** Wait for a page to fully load (network quiet + no spinner). */
export async function waitForPageLoad(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle')
}

/** Format a number as Indonesian Rupiah (matches frontend formatRupiah). */
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style:                 'currency',
    currency:              'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}
