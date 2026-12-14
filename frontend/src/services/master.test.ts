/**
 * Fase 7-8: service-layer tests (PRD 2.4 §8 — validasi).
 * Mock adapters aktif (VITE_USE_MOCK tidak dievaluasi di vitest;
 * import langsung ke kelas Mock via modul service).
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { getCategoryService } from './categoryService'
import { getUnitService } from './unitService'
import { getProductService } from './productService'
import { getInventoryService } from './inventoryService'
import {
  categories,
  units,
  products,
  stockBalances,
  appUsers,
} from '@/mocks/db'

/* helpers ------------------------------------------------------------------ */
function resetArrays() {
  categories.splice(4)
  units.splice(5)
  products.splice(8)
}

describe('categoryService mock', () => {
  beforeEach(resetArrays)

  it('lists seed categories', async () => {
    const result = await getCategoryService().list({})
    expect(result.items.length).toBeGreaterThanOrEqual(4)
  })

  it('creates a new category', async () => {
    const before = categories.length
    const cat = await getCategoryService().create({ name: 'Elektronik', description: 'Alat elektronik' })
    expect(cat.name).toBe('Elektronik')
    expect(categories.length).toBe(before + 1)
  })

  it('rejects duplicate category name', async () => {
    await expect(getCategoryService().create({ name: 'Minuman' })).rejects.toThrow()
  })

  it('updates an existing category', async () => {
    const updated = await getCategoryService().update(1, { name: 'Minuman & Sirup' })
    expect(updated.name).toBe('Minuman & Sirup')
    // Restore for other tests
    await getCategoryService().update(1, { name: 'Minuman', description: 'Air mineral, kopi, teh' })
  })
})

describe('unitService mock', () => {
  it('lists all units', async () => {
    const result = await getUnitService().list()
    expect(result.length).toBeGreaterThanOrEqual(5)
  })

  it('creates a unit', async () => {
    const before = units.length
    await getUnitService().create({ name: 'Karton', abbreviation: 'krt' })
    expect(units.length).toBe(before + 1)
    units.splice(5) // cleanup
  })
})

describe('productService mock', () => {
  it('lists active products', async () => {
    const result = await getProductService().list({ status: 'active' })
    for (const p of result.items) {
      expect(p.status).toBe('active')
    }
  })

  it('rejects duplicate SKU', async () => {
    await expect(
      getProductService().create({
        sku: 'SKU-AMN-600',
        name: 'Air Duplikat',
        categoryId: 1,
        baseUnitId: 1,
        minimumStock: 10,
        status: 'active',
        units: [{ unitId: 1, conversionFactor: 1 }],
        prices: [],
      }),
    ).rejects.toThrow(/SKU/)
  })

  it('rejects base-unit conversion factor !== 1', async () => {
    await expect(
      getProductService().create({
        sku: 'SKU-TEST-001',
        name: 'Test Produk',
        categoryId: 1,
        baseUnitId: 1,
        minimumStock: 0,
        status: 'active',
        units: [{ unitId: 1, conversionFactor: 2 }], // should be 1
        prices: [],
      }),
    ).rejects.toThrow(/faktor konversi satuan dasar/i)
  })

  it('fetches product detail with units and prices', async () => {
    const detail = await getProductService().get(1)
    expect(detail.product.id).toBe(1)
    expect(detail.units.length).toBeGreaterThan(0)
    expect(detail.prices.length).toBeGreaterThan(0)
  })

  it('activates / deactivates a product', async () => {
    const inactive = await getProductService().setStatus(1, 'inactive')
    expect(inactive.status).toBe('inactive')
    const active = await getProductService().setStatus(1, 'active')
    expect(active.status).toBe('active')
  })
})

describe('inventoryService mock', () => {
  it('stock rows include low-stock flag when stock <= minimum', async () => {
    // Product 1 (Air Mineral) has stock 48, min 120 → low
    const result = await getInventoryService().stockRows({})
    const p1 = result.items.find((r) => r.productId === 1)
    expect(p1?.status).toBe('low')
  })

  it('movement rows contain expected reference numbers', async () => {
    const result = await getInventoryService().movementRows({})
    const refs = result.items.map((m) => m.referenceNumber)
    expect(refs).toContain('PO-2026-0001')
  })

  it('staff cannot approve own adjustment', async () => {
    const staff = appUsers.find((u) => u.role === 'staff_gudang')!
    const adj = await getInventoryService().createAdjustment(
      { productId: 2, physicalCount: 230, reason: 'Test' },
      staff,
    )
    await expect(
      getInventoryService().approveAdjustment(adj.id, staff),
    ).rejects.toThrow(/sendiri/)
  })

  it('approved adjustment updates stock balance', async () => {
    const admin = appUsers.find((u) => u.role === 'admin_gudang')!
    const staff = appUsers.find((u) => u.role === 'staff_gudang')!
    const before = stockBalances[2] ?? 0
    const adj = await getInventoryService().createAdjustment(
      { productId: 2, physicalCount: before + 10, reason: 'Opname tambah' },
      staff,
    )
    await getInventoryService().approveAdjustment(adj.id, admin)
    expect(stockBalances[2]).toBe(before + 10)
    // Restore
    stockBalances[2] = before
  })
})
