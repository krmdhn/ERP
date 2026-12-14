/**
 * Purchase & sales service tests.
 * Sales: price resolved from productPrices (mock price authority — task §2).
 */

import { describe, it, expect } from 'vitest'
import { getPurchaseService } from './purchaseService'
import { getSalesService } from './salesService'
import { purchases, sales, stockBalances, productPrices, appUsers } from '@/mocks/db'

const buyer  = appUsers.find((u) => u.role === 'admin_gudang')!
const seller = appUsers.find((u) => u.role === 'staff_penjualan')!

describe('purchaseService mock', () => {
  it('lists purchase orders', async () => {
    const result = await getPurchaseService().list({})
    expect(result.items.length).toBeGreaterThanOrEqual(3)
  })

  it('creates a draft without touching stock', async () => {
    const stockBefore = stockBalances[1] ?? 0
    await getPurchaseService().create(
      { supplierId: 1, date: '2026-12-09',
        items: [{ productId: 1, unitId: 3, quantity: 2, purchasePrice: 95000 }],
        post: false },
      buyer,
    )
    expect(stockBalances[1]).toBe(stockBefore)
    purchases.shift()
  })

  it('receives a purchase and increases stock', async () => {
    const stockBefore = stockBalances[1] ?? 0
    const po = await getPurchaseService().create(
      { supplierId: 1, date: '2026-12-09',
        items: [{ productId: 1, unitId: 3, quantity: 2, purchasePrice: 95000 }],
        post: true },
      buyer,
    )
    await getPurchaseService().receive(po.id, buyer)
    expect(stockBalances[1]).toBe(stockBefore + 96)
    stockBalances[1] = stockBefore
    purchases.shift()
  })

  it('rejects receipt of a draft directly', async () => {
    const po = await getPurchaseService().create(
      { supplierId: 1, date: '2026-12-09',
        items: [{ productId: 1, unitId: 1, quantity: 10, purchasePrice: 2200 }],
        post: false },
      buyer,
    )
    await expect(getPurchaseService().receive(po.id, buyer)).rejects.toThrow()
    purchases.shift()
  })
})

describe('salesService mock — price authority', () => {
  it('lists sales orders', async () => {
    const result = await getSalesService().list({})
    expect(result.items.length).toBeGreaterThanOrEqual(3)
  })

  it('resolves selling_price from productPrices — not from input', async () => {
    // Product 1 unit 1 sale price = 3000 (from mock productPrices id=4)
    const stockBefore = stockBalances[1] ?? 0
    const so = await getSalesService().create(
      { customerId: 1, date: '2026-12-09',
        items: [{ productId: 1, unitId: 1, quantity: 3 }],
        post: false },
      seller,
    )
    // Price must come from productPrices, not from input (which has none)
    expect(so.items[0]!.sellingPrice).toBe(3000)
    expect(so.items[0]!.subtotal).toBe(9000)       // 3 × 3000
    expect(so.totalAmount).toBe(9000)
    expect(stockBalances[1]).toBe(stockBefore)   // draft: stock unchanged
    sales.shift()
  })

  it('rejects sale when no price configured for product+unit', async () => {
    // Add a unit to product 1 that has NO sale price configured
    const { productUnits, productPrices } = await import('@/mocks/db')
    const tempUnitId = 4 // 'sak' unit exists in mock
    const tempPu = { id: 9998, productId: 1, unitId: tempUnitId, conversionFactor: 100 }
    productUnits.push(tempPu)
    // Confirm no sale price exists for product 1 + sak
    const hasPrice = productPrices.some(
      (pp) => pp.productId === 1 && pp.unitId === tempUnitId && pp.priceType === 'sale',
    )
    expect(hasPrice).toBe(false)

    await expect(
      getSalesService().create(
        { customerId: 1, date: '2026-12-09',
          items: [{ productId: 1, unitId: tempUnitId, quantity: 1 }],
          post: false },
        seller,
      ),
    ).rejects.toThrow(/harga jual belum dikonfigurasi/i)

    // Cleanup
    const idx = productUnits.findIndex((pu) => pu.id === 9998)
    if (idx !== -1) productUnits.splice(idx, 1)
  })

  it('blocks posting when stock is insufficient', async () => {
    await expect(
      getSalesService().create(
        { customerId: 1, date: '2026-12-09',
          items: [{ productId: 4, unitId: 1, quantity: 100 }],
          post: true },
        seller,
      ),
    ).rejects.toThrow(/tidak mencukupi/)
  })

  it('draft does not reduce stock', async () => {
    const stockBefore = stockBalances[2] ?? 0
    const so = await getSalesService().create(
      { customerId: 1, date: '2026-12-09',
        items: [{ productId: 2, unitId: 1, quantity: 2 }],
        post: false },
      seller,
    )
    expect(stockBalances[2]).toBe(stockBefore)
    expect(so.status).toBe('DRAFT')
    // Price resolved from master: product 2 unit 1 sale = 2500
    expect(so.items[0]!.sellingPrice).toBe(2500)
    sales.shift()
  })

  it('posting reduces stock and records movement', async () => {
    const stockBefore = stockBalances[2] ?? 0
    const so = await getSalesService().create(
      { customerId: 1, date: '2026-12-09',
        items: [{ productId: 2, unitId: 1, quantity: 2 }],
        post: true },
      seller,
    )
    expect(stockBalances[2]).toBe(stockBefore - 2)
    expect(so.status).toBe('COMPLETED')
    stockBalances[2] = stockBefore
    sales.shift()
  })

  it('uses effective_date — price on transaction date, not future price', async () => {
    // Temporarily add a future price that should NOT be picked
    const future = { id: 9999, productId: 1, unitId: 1, priceType: 'sale' as const,
                     amount: 99999, effectiveDate: '2027-01-01' }
    productPrices.push(future)
    const so = await getSalesService().create(
      { customerId: 1, date: '2026-12-09',
        items: [{ productId: 1, unitId: 1, quantity: 1 }],
        post: false },
      seller,
    )
    // Must use the 2026-11-01 price (3000), not the future 99999
    expect(so.items[0]!.sellingPrice).toBe(3000)
    // Cleanup
    const idx = productPrices.findIndex((p) => p.id === 9999)
    if (idx !== -1) productPrices.splice(idx, 1)
    sales.shift()
  })
})
