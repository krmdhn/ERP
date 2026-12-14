import { test, expect } from '@playwright/test'
import { E2E_USERS, E2E_DATA } from '../fixtures/users'
import { loginAs } from '../fixtures/helpers'

const API = 'http://localhost:8001'
const FE  = 'http://localhost:5173'

test.describe('Purchase E2E', () => {

  /**
   * Full purchase flow:
   * Create PO with 10 dus → post → receive
   * Expected: stock increases by 10 × 48 = 480 pcs
   */
  test('full purchase flow: create → post → receive → verify stock', async ({ page }) => {
    await loginAs(page, E2E_USERS.adminGudang)

    // 1. Find E2E product
    const prodList = await page.request.get(`${API}/api/products?search=E2E-AMN-001`)
    const product = (await prodList.json()).items[0] as { id: number; sku: string }
    expect(product).toBeTruthy()

    // 2. Find pcs unit and dus unit
    const units = (await (await page.request.get(`${API}/api/units`)).json()).data as Array<{ id: number; abbreviation: string }>
    const dusUnit = units.find((u) => u.abbreviation === 'dus')
    expect(dusUnit).toBeTruthy()

    // 3. Find supplier
    const suppliers = await page.request.get(`${API}/api/suppliers?search=PT Sumber E2E`)
    const supplier = (await suppliers.json()).items[0] as { id: number }
    expect(supplier).toBeTruthy()

    // 4. Record stock BEFORE
    const stockBefore = await page.request.get(`${API}/api/inventory/stock?search=E2E-AMN-001`)
    const stockBeforeItem = (await stockBefore.json()).items[0] as { availableStock: number } | undefined
    const qtyBefore = stockBeforeItem?.availableStock ?? 0

    // 5. Create PO with 10 dus
    const today = new Date().toISOString().split('T')[0]!
    const poRes = await page.request.post(`${API}/api/purchases`, {
      data: {
        supplier_id: supplier.id,
        date:        today,
        notes:       'E2E purchase test',
        post:        false,
        items: [{
          product_id:     product.id,
          unit_id:        dusUnit!.id,
          quantity:       10,
          purchase_price: E2E_DATA.product.purchasePricePerDus,
        }],
      },
    })
    expect(poRes.status()).toBe(201)
    const po = (await poRes.json()).data
    expect(po.status).toBe('DRAFT')
    expect(parseFloat(po.totalAmount)).toBe(10 * E2E_DATA.product.purchasePricePerDus)
    const poId = po.id

    // 6. Post PO (DRAFT → WAITING_RECEIPT)
    const postRes = await page.request.post(`${API}/api/purchases/${poId}/post`)
    expect(postRes.status()).toBe(200)
    expect((await postRes.json()).data.status).toBe('WAITING_RECEIPT')

    // 7. Receive goods (WAITING_RECEIPT → COMPLETED)
    const receiveRes = await page.request.post(`${API}/api/purchases/${poId}/receive`)
    expect(receiveRes.status()).toBe(200)
    expect((await receiveRes.json()).data.status).toBe('COMPLETED')

    // 8. Verify stock increased by 10 × 48 = 480
    const stockAfter = await page.request.get(`${API}/api/inventory/stock?search=E2E-AMN-001`)
    const stockAfterItem = (await stockAfter.json()).items[0] as { availableStock: number }
    const expectedIncrease = 10 * E2E_DATA.product.pcsPerDus  // 480
    expect(stockAfterItem.availableStock).toBe(qtyBefore + expectedIncrease)

    // 9. Verify stock movement recorded
    const movements = await page.request.get(`${API}/api/inventory/movements?reference=${po.purchaseNumber}`)
    const movItems = (await movements.json()).items as Array<{ movementType: string; quantityBase: number }>
    const inMovement = movItems.find((m) => m.movementType === 'IN')
    expect(inMovement).toBeTruthy()
    expect(inMovement!.quantityBase).toBe(expectedIncrease)
  })

  test('draft purchase does NOT change stock', async ({ page }) => {
    await loginAs(page, E2E_USERS.adminGudang)

    const prodList = await page.request.get(`${API}/api/products?search=E2E-AMN-001`)
    const product = (await prodList.json()).items[0] as { id: number }
    const units = (await (await page.request.get(`${API}/api/units`)).json()).data as Array<{ id: number; abbreviation: string }>
    const pcsUnit = units.find((u) => u.abbreviation === 'pcs')!
    const suppliers = await page.request.get(`${API}/api/suppliers?search=PT Sumber E2E`)
    const supplier = (await suppliers.json()).items[0] as { id: number }

    const stockBefore = await page.request.get(`${API}/api/inventory/stock?search=E2E-AMN-001`)
    const qtyBefore = (await stockBefore.json()).items[0]?.availableStock ?? 0

    await page.request.post(`${API}/api/purchases`, {
      data: {
        supplier_id: supplier.id,
        date:        new Date().toISOString().split('T')[0],
        post:        false,
        items: [{ product_id: product.id, unit_id: pcsUnit.id, quantity: 100, purchase_price: 2200 }],
      },
    })

    const stockAfter = await page.request.get(`${API}/api/inventory/stock?search=E2E-AMN-001`)
    const qtyAfter = (await stockAfter.json()).items[0]?.availableStock ?? 0
    expect(qtyAfter).toBe(qtyBefore)
  })

  test('cancel purchase before receipt', async ({ page }) => {
    await loginAs(page, E2E_USERS.adminGudang)

    const prodList = await page.request.get(`${API}/api/products?search=E2E-AMN-001`)
    const product = (await prodList.json()).items[0] as { id: number }
    const units = (await (await page.request.get(`${API}/api/units`)).json()).data as Array<{ id: number; abbreviation: string }>
    const pcsUnit = units.find((u) => u.abbreviation === 'pcs')!
    const suppliers = await page.request.get(`${API}/api/suppliers?search=PT Sumber E2E`)
    const supplier = (await suppliers.json()).items[0] as { id: number }

    const poRes = await page.request.post(`${API}/api/purchases`, {
      data: {
        supplier_id: supplier.id,
        date: new Date().toISOString().split('T')[0],
        post: false,
        items: [{ product_id: product.id, unit_id: pcsUnit.id, quantity: 5, purchase_price: 2200 }],
      },
    })
    const poId = (await poRes.json()).data.id

    const cancelRes = await page.request.post(`${API}/api/purchases/${poId}/cancel`)
    expect(cancelRes.status()).toBe(200)
    expect((await cancelRes.json()).data.status).toBe('CANCELLED')
  })

  test('purchase list page loads in browser', async ({ page }) => {
    await page.goto(`${FE}/purchases`)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText(/pembelian|purchase/i).first()).toBeVisible({ timeout: 8_000 })
  })

})
