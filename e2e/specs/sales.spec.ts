import { test, expect } from '@playwright/test'
import { E2E_USERS, E2E_DATA } from '../fixtures/users'
import { loginAs } from '../fixtures/helpers'

const API = 'http://localhost:8001'
const FE  = 'http://localhost:5173'

test.describe('Sales E2E', () => {

  /** Ensure there's stock before sales tests. */
  test.beforeAll(async ({ browser }) => {
    const context = await browser.newContext()
    const page    = await context.newPage()
    await loginAs(page, E2E_USERS.adminGudang)

    const prodList = await page.request.get(`${API}/api/products?search=E2E-AMN-001`)
    const product = (await prodList.json()).items[0] as { id: number } | undefined
    if (!product) { await context.close(); return }

    const units = (await (await page.request.get(`${API}/api/units`)).json()).data as Array<{ id: number; abbreviation: string }>
    const dusUnit = units.find((u) => u.abbreviation === 'dus')!
    const suppliers = await page.request.get(`${API}/api/suppliers?search=PT Sumber E2E`)
    const supplier = (await suppliers.json()).items[0] as { id: number }

    // Buy 50 dus = 2400 pcs to ensure plenty of stock
    const po = await page.request.post(`${API}/api/purchases`, {
      data: {
        supplier_id: supplier.id,
        date: new Date().toISOString().split('T')[0],
        post: false,
        items: [{ product_id: product.id, unit_id: dusUnit.id, quantity: 50, purchase_price: 95000 }],
      },
    })
    const poId = (await po.json()).data.id
    await page.request.post(`${API}/api/purchases/${poId}/post`)
    await page.request.post(`${API}/api/purchases/${poId}/receive`)
    await context.close()
  })

  /**
   * Full sales flow:
   * Sell 2 lusin → backend resolves price → post → verify stock -24 pcs
   */
  test('full sales flow: create → post → verify stock (backend price authority)', async ({ page }) => {
    await loginAs(page, E2E_USERS.staffSales)

    // Find E2E product
    const prodList = await page.request.get(`${API}/api/products?search=E2E-AMN-001`)
    const product = (await prodList.json()).items[0] as { id: number; sku: string }
    expect(product).toBeTruthy()

    const units = (await (await page.request.get(`${API}/api/units`)).json()).data as Array<{ id: number; abbreviation: string }>
    const lusinUnit = units.find((u) => u.abbreviation === 'lusin')!
    expect(lusinUnit).toBeTruthy()

    const customers = await page.request.get(`${API}/api/customers?search=Toko E2E`)
    const customer = (await customers.json()).items[0] as { id: number }
    expect(customer).toBeTruthy()

    // Record stock BEFORE
    const stockBefore = await page.request.get(`${API}/api/inventory/stock?search=E2E-AMN-001`)
    const qtyBefore = (await stockBefore.json()).items[0]?.availableStock ?? 0

    const today = new Date().toISOString().split('T')[0]!

    // Create SO — NO selling_price sent (backend price authority)
    const soRes = await page.request.post(`${API}/api/sales`, {
      data: {
        customer_id: customer.id,
        date:        today,
        notes:       'E2E sales test',
        post:        false,
        items: [{
          product_id: product.id,
          unit_id:    lusinUnit.id,
          quantity:   2,
          // selling_price intentionally omitted
        }],
      },
    })
    expect(soRes.status()).toBe(201)
    const so = (await soRes.json()).data
    const soId = so.id

    // Backend must resolve price from master
    const soItem = so.items[0]
    expect(parseFloat(soItem.sellingPrice)).toBe(E2E_DATA.product.pricePerLusin)   // 34000
    expect(parseFloat(soItem.subtotal)).toBe(2 * E2E_DATA.product.pricePerLusin)   // 68000
    expect(parseFloat(so.totalAmount)).toBe(68000)
    expect(so.status).toBe('DRAFT')

    // Stock unchanged while DRAFT
    const stockDraft = await page.request.get(`${API}/api/inventory/stock?search=E2E-AMN-001`)
    expect((await stockDraft.json()).items[0].availableStock).toBe(qtyBefore)

    // Post SO
    const postRes = await page.request.post(`${API}/api/sales/${soId}/post`)
    expect(postRes.status()).toBe(200)
    expect((await postRes.json()).data.status).toBe('COMPLETED')

    // Stock must decrease by 2 × 12 = 24
    const stockAfter = await page.request.get(`${API}/api/inventory/stock?search=E2E-AMN-001`)
    const qtyAfter = (await stockAfter.json()).items[0]?.availableStock
    expect(qtyAfter).toBe(qtyBefore - 2 * E2E_DATA.product.pcsPerLusin)  // -24

    // Invoice created automatically
    const invoiceRes = await page.request.get(`${API}/api/sales/${soId}/invoice`)
    expect(invoiceRes.status()).toBe(200)
    const invoice = (await invoiceRes.json()).data
    expect(invoice.invoiceNumber).toMatch(/^INV-\d{4}-\d{4}$/)
    expect(parseFloat(invoice.totalAmount)).toBe(68000)
    expect(invoice.customerName).toBe(E2E_DATA.customer.name)
  })

  test('overselling is prevented by backend', async ({ page }) => {
    await loginAs(page, E2E_USERS.staffSales)

    const prodList = await page.request.get(`${API}/api/products?search=E2E-AMN-001`)
    const product = (await prodList.json()).items[0] as { id: number }
    const units = (await (await page.request.get(`${API}/api/units`)).json()).data as Array<{ id: number; abbreviation: string }>
    const pcsUnit = units.find((u) => u.abbreviation === 'pcs')!
    const customers = await page.request.get(`${API}/api/customers?search=Toko E2E`)
    const customer = (await customers.json()).items[0] as { id: number }

    // Check current stock
    const stockRes = await page.request.get(`${API}/api/inventory/stock?search=E2E-AMN-001`)
    const currentStock = (await stockRes.json()).items[0]?.availableStock ?? 0

    // Create SO — post directly with quantity far exceeding stock
    const soRes = await page.request.post(`${API}/api/sales`, {
      data: {
        customer_id: customer.id,
        date: new Date().toISOString().split('T')[0],
        post: false,
        items: [{ product_id: product.id, unit_id: pcsUnit.id, quantity: 999999 }],
      },
    })
    expect(soRes.status()).toBe(201)
    const soId = (await soRes.json()).data.id

    // Post must fail with 422 (insufficient stock)
    const postRes = await page.request.post(`${API}/api/sales/${soId}/post`)
    expect(postRes.status()).toBe(422)

    // Stock unchanged
    const stockAfter = await page.request.get(`${API}/api/inventory/stock?search=E2E-AMN-001`)
    expect((await stockAfter.json()).items[0]?.availableStock).toBe(currentStock)
  })

  test('price manipulation from frontend is ignored', async ({ page }) => {
    await loginAs(page, E2E_USERS.staffSales)

    const prodList = await page.request.get(`${API}/api/products?search=E2E-AMN-001`)
    const product = (await prodList.json()).items[0] as { id: number }
    const units = (await (await page.request.get(`${API}/api/units`)).json()).data as Array<{ id: number; abbreviation: string }>
    const pcsUnit = units.find((u) => u.abbreviation === 'pcs')!
    const customers = await page.request.get(`${API}/api/customers?search=Toko E2E`)
    const customer = (await customers.json()).items[0] as { id: number }

    // Try to inject selling_price = 1 (fraudulent low price)
    const soRes = await page.request.post(`${API}/api/sales`, {
      data: {
        customer_id: customer.id,
        date: new Date().toISOString().split('T')[0],
        post: false,
        items: [{
          product_id:    product.id,
          unit_id:       pcsUnit.id,
          quantity:      1,
          selling_price: 1,  // malicious: 1 Rupiah
        }],
      },
    })
    expect(soRes.status()).toBe(201)
    const item = (await soRes.json()).data.items[0]

    // Backend ignores injected price, uses master price (3000)
    expect(parseFloat(item.sellingPrice)).toBe(E2E_DATA.product.pricePerPcs)  // 3000
  })

  test('cancel DRAFT sales order', async ({ page }) => {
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

    const cancelRes = await page.request.post(`${API}/api/sales/${soId}/cancel`)
    expect(cancelRes.status()).toBe(200)
    expect((await cancelRes.json()).data.status).toBe('CANCELLED')
  })

  test('sales list page loads in browser', async ({ page }) => {
    await page.goto(`${FE}/sales`)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText(/penjualan|sales/i).first()).toBeVisible({ timeout: 8_000 })
  })

})
