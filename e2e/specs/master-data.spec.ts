import { test, expect } from '@playwright/test'
import { E2E_USERS, E2E_DATA } from '../fixtures/users'
import { loginAs } from '../fixtures/helpers'

const API = 'http://localhost:8001'
const FE  = 'http://localhost:5173'

test.describe('Master Data', () => {

  test.beforeEach(async ({ page }) => {
    await loginAs(page, E2E_USERS.adminGudang)
  })

  test('category CRUD', async ({ page }) => {
    const name = `Kat E2E ${Date.now()}`
    // Create
    const createRes = await page.request.post(`${API}/api/categories`, {
      data: { name, description: 'E2E test category' },
    })
    expect(createRes.status()).toBe(201)
    const cat = (await createRes.json()).data
    expect(cat.name).toBe(name)

    // List and find
    const listRes = await page.request.get(`${API}/api/categories?search=${encodeURIComponent(name)}`)
    const list = (await listRes.json()).items as Array<{ id: number; name: string }>
    expect(list.some((c) => c.name === name)).toBe(true)

    // Update
    const updateRes = await page.request.put(`${API}/api/categories/${cat.id}`, {
      data: { name: name + ' Updated', description: 'Updated' },
    })
    expect(updateRes.status()).toBe(200)
    expect((await updateRes.json()).data.name).toBe(name + ' Updated')

    // Search case-insensitive
    const ciRes = await page.request.get(`${API}/api/categories?search=${encodeURIComponent(name.toLowerCase())} updated`)
    expect((ciRes.status())).toBe(200)
  })

  test('unit CRUD', async ({ page }) => {
    const abbr = `ue${Date.now() % 10000}`
    const createRes = await page.request.post(`${API}/api/units`, {
      data: { name: `Unit E2E ${abbr}`, abbreviation: abbr },
    })
    expect(createRes.status()).toBe(201)
    const unit = (await createRes.json()).data

    // Search
    const listRes = await page.request.get(`${API}/api/units?search=${abbr}`)
    const found = (await listRes.json()).data as Array<{ abbreviation: string }>
    expect(found.some((u) => u.abbreviation === abbr)).toBe(true)

    // Update
    const updateRes = await page.request.put(`${API}/api/units/${unit.id}`, {
      data: { name: `Unit E2E ${abbr} Updated`, abbreviation: abbr },
    })
    expect(updateRes.status()).toBe(200)
  })

  test('supplier CRUD', async ({ page }) => {
    const name = `Supplier E2E ${Date.now()}`
    const createRes = await page.request.post(`${API}/api/suppliers`, {
      data: { name, phone: '021-TEST', address: 'Jl. Test', status: 'active' },
    })
    expect(createRes.status()).toBe(201)
    const sup = (await createRes.json()).data

    // Search by name
    const listRes = await page.request.get(`${API}/api/suppliers?search=${encodeURIComponent(name.substring(0, 10))}`)
    expect(listRes.status()).toBe(200)

    // Update
    const updateRes = await page.request.put(`${API}/api/suppliers/${sup.id}`, {
      data: { name: name + ' Updated', status: 'inactive' },
    })
    expect(updateRes.status()).toBe(200)
    expect((await updateRes.json()).data.status).toBe('inactive')
  })

  test('customer CRUD — via staff_penjualan (customers.manage)', async ({ page }) => {
    // staff_penjualan now has customers.manage
    await loginAs(page, E2E_USERS.staffSales)

    const name = `Customer E2E ${Date.now()}`
    const createRes = await page.request.post(`${API}/api/customers`, {
      data: { name, phone: '021-CUST', address: 'Jl. Cust', status: 'active' },
    })
    expect(createRes.status()).toBe(201)
    const cust = (await createRes.json()).data

    const listRes = await page.request.get(`${API}/api/customers?search=${encodeURIComponent(name.substring(0, 8))}`)
    expect(listRes.status()).toBe(200)

    const updateRes = await page.request.put(`${API}/api/customers/${cust.id}`, {
      data: { name: name + ' Updated', status: 'active' },
    })
    expect(updateRes.status()).toBe(200)
  })

  test('product search by name and SKU', async ({ page }) => {
    // Search by SKU
    const skuRes = await page.request.get(`${API}/api/products?search=E2E-AMN`)
    expect(skuRes.status()).toBe(200)
    const skuItems = (await skuRes.json()).items as Array<{ sku: string }>
    expect(skuItems.some((p) => p.sku === E2E_DATA.product.sku)).toBe(true)

    // Search by name (case-insensitive)
    const nameRes = await page.request.get(`${API}/api/products?search=air mineral`)
    expect(nameRes.status()).toBe(200)
    const nameItems = (await nameRes.json()).items as Array<{ name: string }>
    expect(nameItems.length).toBeGreaterThan(0)

    // Empty search returns all
    const allRes = await page.request.get(`${API}/api/products`)
    expect((await allRes.json()).total).toBeGreaterThan(0)

    // Not found
    const noneRes = await page.request.get(`${API}/api/products?search=zzznotfound123`)
    expect((await noneRes.json()).items).toHaveLength(0)
  })

  test('product detail includes units and prices', async ({ page }) => {
    // Find E2E product
    const listRes = await page.request.get(`${API}/api/products?search=E2E-AMN`)
    const items = (await listRes.json()).items as Array<{ id: number }>
    expect(items.length).toBeGreaterThan(0)
    const productId = items[0]!.id

    const detailRes = await page.request.get(`${API}/api/products/${productId}`)
    expect(detailRes.status()).toBe(200)
    const detail = await detailRes.json()

    // Should have units (pcs, lusin, dus)
    expect(detail.data.units.length).toBeGreaterThanOrEqual(3)
    // Should have sale prices
    const salePrices = detail.data.prices.filter((p: { priceType: string }) => p.priceType === 'sale')
    expect(salePrices.length).toBeGreaterThanOrEqual(1)
  })

  test('product page loads in browser', async ({ page }) => {
    await page.goto(`${FE}/master/products`)
    await page.waitForLoadState('networkidle')
    await expect(page.getByText(/produk|product/i).first()).toBeVisible({ timeout: 8_000 })
  })

})
