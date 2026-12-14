import { test, expect } from '@playwright/test'
import { E2E_USERS, E2E_DATA } from '../fixtures/users'
import { loginAs } from '../fixtures/helpers'

const API = 'http://localhost:8001'
const FE  = 'http://localhost:5173'

test.describe('Invoice and Reports', () => {

  test('invoice data is accurate', async ({ page }) => {
    // Create and post a sale to generate invoice
    await loginAs(page, E2E_USERS.staffSales)

    const prodList = await page.request.get(`${API}/api/products?search=E2E-AMN-001`)
    const product = (await prodList.json()).items[0] as { id: number }
    const units = (await (await page.request.get(`${API}/api/units`)).json()).data as Array<{ id: number; abbreviation: string }>
    const pcsUnit = units.find((u) => u.abbreviation === 'pcs')!
    const customers = await page.request.get(`${API}/api/customers?search=Toko E2E`)
    const customer = (await customers.json()).items[0] as { id: number }

    const soRes = await page.request.post(`${API}/api/sales`, {
      data: {
        customer_id: customer.id,
        date: new Date().toISOString().split('T')[0],
        post: true,  // post immediately
        items: [{ product_id: product.id, unit_id: pcsUnit.id, quantity: 3 }],
      },
    })
    const soId = (await soRes.json()).data.id

    // Get invoice
    const invRes = await page.request.get(`${API}/api/sales/${soId}/invoice`)
    expect(invRes.status()).toBe(200)
    const inv = (await invRes.json()).data

    // Invoice number format
    expect(inv.invoiceNumber).toMatch(/^INV-\d{4}-\d{4}$/)
    // Customer name
    expect(inv.customerName).toBe(E2E_DATA.customer.name)
    // Items
    expect(inv.items).toHaveLength(1)
    expect(inv.items[0].quantity).toBe(3)
    expect(parseFloat(inv.items[0].unitPrice)).toBe(E2E_DATA.product.pricePerPcs)  // 3000
    expect(parseFloat(inv.items[0].subtotal)).toBe(3 * E2E_DATA.product.pricePerPcs)  // 9000
    // Total
    expect(parseFloat(inv.totalAmount)).toBe(9000)
    // issuedAt present
    expect(inv.issuedAt).toBeTruthy()
  })

  test('invoice not available for DRAFT order', async ({ page }) => {
    await loginAs(page, E2E_USERS.staffSales)

    const prodList = await page.request.get(`${API}/api/products?search=E2E-AMN-001`)
    const product = (await prodList.json()).items[0] as { id: number }
    const units = (await (await page.request.get(`${API}/api/units`)).json()).data as Array<{ id: number; abbreviation: string }>
    const pcsUnit = units.find((u) => u.abbreviation === 'pcs')!
    const customers = await page.request.get(`${API}/api/customers?search=Toko E2E`)
    const customer = (await customers.json()).items[0] as { id: number }

    const soRes = await page.request.post(`${API}/api/sales`, {
      data: {
        customer_id: customer.id,
        date: new Date().toISOString().split('T')[0],
        post: false,
        items: [{ product_id: product.id, unit_id: pcsUnit.id, quantity: 1 }],
      },
    })
    const soId = (await soRes.json()).data.id

    const invRes = await page.request.get(`${API}/api/sales/${soId}/invoice`)
    expect(invRes.status()).toBe(422)
  })

  test.describe('Reports', () => {

    test.beforeEach(async ({ page }) => {
      await loginAs(page, E2E_USERS.management)
    })

    test('stock report returns all products', async ({ page }) => {
      const res = await page.request.get(`${API}/api/reports/stock`)
      expect(res.status()).toBe(200)
      const data = (await res.json()).data as Array<unknown>
      expect(data.length).toBeGreaterThan(0)
    })

    test('purchase report filter by date', async ({ page }) => {
      const today = new Date().toISOString().split('T')[0]!
      const res = await page.request.get(`${API}/api/reports/purchases?date_from=${today}&date_to=${today}`)
      expect(res.status()).toBe(200)
      // May or may not have rows depending on today's data
      const data = await res.json()
      expect(Array.isArray(data.data)).toBe(true)
    })

    test('sales report filter by date', async ({ page }) => {
      const today = new Date().toISOString().split('T')[0]!
      const res = await page.request.get(`${API}/api/reports/sales?date_from=${today}&date_to=${today}`)
      expect(res.status()).toBe(200)
      const data = (await res.json()).data as Array<{ subtotal: number }>
      // All returned rows should have positive subtotals
      for (const row of data) {
        expect(parseFloat(String(row.subtotal))).toBeGreaterThan(0)
      }
    })

    test('valuation report returns 503 (blocked pending costing decision)', async ({ page }) => {
      const res = await page.request.get(`${API}/api/reports/valuation`)
      expect(res.status()).toBe(503)
    })

    test('report pages load in browser without errors', async ({ page }) => {
      await loginAs(page, E2E_USERS.management)
      await page.goto(`${FE}/reports/stock`)
      await page.waitForLoadState('networkidle')
      await expect(page.getByText(/stok|stock/i).first()).toBeVisible({ timeout: 8_000 })

      await page.goto(`${FE}/reports/sales`)
      await page.waitForLoadState('networkidle')
      await expect(page.getByText(/penjualan|sales/i).first()).toBeVisible({ timeout: 8_000 })
    })

  })

  test('dashboard summary reflects posted transactions', async ({ page }) => {
    await loginAs(page, E2E_USERS.adminGudang)
    const res = await page.request.get(`${API}/api/dashboard/summary?period=today`)
    expect(res.status()).toBe(200)
    const data = (await res.json()).data
    // Basic shape checks
    expect(typeof data.totalProducts).toBe('number')
    expect(typeof data.totalAvailableStock).toBe('number')
    expect(typeof data.purchasesCount).toBe('number')
    expect(typeof data.salesCount).toBe('number')
  })

})
