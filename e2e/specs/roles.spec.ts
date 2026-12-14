import { test, expect } from '@playwright/test'
import { E2E_USERS } from '../fixtures/users'
import { loginAs } from '../fixtures/helpers'

const FE  = 'http://localhost:5173'
const API = 'http://localhost:8001'

test.describe('Role-based access', () => {

  test.describe('staff_penjualan', () => {

    test('can access sales but NOT purchases via API', async ({ page }) => {
      await loginAs(page, E2E_USERS.staffSales)

      const salesRes = await page.request.get(`${API}/api/sales`)
      expect(salesRes.status()).toBe(200)

      const purchasesRes = await page.request.get(`${API}/api/purchases`)
      expect(purchasesRes.status()).toBe(403)
    })

    test('cannot POST to products endpoint', async ({ page }) => {
      await loginAs(page, E2E_USERS.staffSales)
      const res = await page.request.post(`${API}/api/products`, {
        data: { sku: 'HACK-001', name: 'Hacked', category_id: 1, base_unit_id: 1,
                minimum_stock: 0, status: 'active', units: [], prices: [] },
      })
      expect(res.status()).toBe(403)
    })

    test('cannot access inventory adjustments approve', async ({ page }) => {
      await loginAs(page, E2E_USERS.staffSales)
      const res = await page.request.post(`${API}/api/inventory/adjustments/9999/approve`)
      // 403 (no permission) or 404 (not found after 403 middleware) — either means blocked
      expect([403, 404]).toContain(res.status())
    })

    test('cannot manage users', async ({ page }) => {
      await loginAs(page, E2E_USERS.staffSales)
      const res = await page.request.get(`${API}/api/users`)
      expect(res.status()).toBe(403)
    })

    test('can read categories and units (for transaction forms)', async ({ page }) => {
      await loginAs(page, E2E_USERS.staffSales)
      expect((await page.request.get(`${API}/api/categories`)).status()).toBe(200)
      expect((await page.request.get(`${API}/api/units`)).status()).toBe(200)
    })

  })

  test.describe('staff_gudang', () => {

    test('can access inventory but NOT sales', async ({ page }) => {
      await loginAs(page, E2E_USERS.staffGudang)

      expect((await page.request.get(`${API}/api/inventory/stock`)).status()).toBe(200)
      expect((await page.request.get(`${API}/api/sales`)).status()).toBe(403)
    })

    test('can request adjustment but NOT approve', async ({ page }) => {
      await loginAs(page, E2E_USERS.staffGudang)

      // Can POST new adjustment (request)
      const products = await (await page.request.get(`${API}/api/inventory/stock`)).json()
      const product = products.items?.[0]
      if (!product) test.skip()

      const reqRes = await page.request.post(`${API}/api/inventory/adjustments`, {
        data: { product_id: product.productId, physical_count: 50, reason: 'E2E test' },
      })
      expect(reqRes.status()).toBe(201)
      const adjId = (await reqRes.json()).data.id

      // Cannot approve own adjustment
      const approveRes = await page.request.post(`${API}/api/inventory/adjustments/${adjId}/approve`)
      expect(approveRes.status()).toBe(403)
    })

    test('can read categories and units', async ({ page }) => {
      await loginAs(page, E2E_USERS.staffGudang)
      expect((await page.request.get(`${API}/api/categories`)).status()).toBe(200)
      expect((await page.request.get(`${API}/api/units`)).status()).toBe(200)
    })

    test('cannot create categories', async ({ page }) => {
      await loginAs(page, E2E_USERS.staffGudang)
      const res = await page.request.post(`${API}/api/categories`, { data: { name: 'Hacked Cat' } })
      expect(res.status()).toBe(403)
    })

  })

  test.describe('management', () => {

    test('can view dashboard and reports', async ({ page }) => {
      await loginAs(page, E2E_USERS.management)
      expect((await page.request.get(`${API}/api/dashboard/summary`)).status()).toBe(200)
      expect((await page.request.get(`${API}/api/reports/stock`)).status()).toBe(200)
    })

    test('cannot create or modify anything', async ({ page }) => {
      await loginAs(page, E2E_USERS.management)
      expect((await page.request.post(`${API}/api/products`, { data: {} })).status()).toBe(403)
      expect((await page.request.post(`${API}/api/sales`, { data: {} })).status()).toBe(403)
      expect((await page.request.post(`${API}/api/purchases`, { data: {} })).status()).toBe(403)
      expect((await page.request.post(`${API}/api/categories`, { data: {} })).status()).toBe(403)
      expect((await page.request.get(`${API}/api/users`)).status()).toBe(403)
    })

  })

  test.describe('admin_gudang', () => {

    test('can manage purchases and inventory but not sales', async ({ page }) => {
      await loginAs(page, E2E_USERS.adminGudang)
      expect((await page.request.get(`${API}/api/purchases`)).status()).toBe(200)
      expect((await page.request.get(`${API}/api/inventory/stock`)).status()).toBe(200)
      expect((await page.request.get(`${API}/api/sales`)).status()).toBe(403)
    })

    test('can create categories and units', async ({ page }) => {
      await loginAs(page, E2E_USERS.adminGudang)
      const catRes = await page.request.post(`${API}/api/categories`, {
        data: { name: `E2E Cat ${Date.now()}` },
      })
      expect(catRes.status()).toBe(201)

      const unitRes = await page.request.post(`${API}/api/units`, {
        data: { name: `E2E Unit ${Date.now()}`, abbreviation: `eu${Date.now() % 1000}` },
      })
      expect(unitRes.status()).toBe(201)
    })

  })

  test.describe('super_admin', () => {

    test('can access all endpoints', async ({ page }) => {
      await loginAs(page, E2E_USERS.superAdmin)
      expect((await page.request.get(`${API}/api/users`)).status()).toBe(200)
      expect((await page.request.get(`${API}/api/sales`)).status()).toBe(200)
      expect((await page.request.get(`${API}/api/purchases`)).status()).toBe(200)
      expect((await page.request.get(`${API}/api/integrations/google-sheets/status`)).status()).toBe(200)
    })

  })

})
