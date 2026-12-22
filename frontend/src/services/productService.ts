/**
 * productService (PRD 6.3). Adapter mock/API.
 * Validasi: SKU unik, konversi > 0, base unit faktor 1, harga >= 0.
 */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { categories, productPrices, productUnits, products, stockBalances, units, nextId } from '@/mocks/db'
import { delay, matches, paginate } from '@/mocks/helpers'
import type {
  ListQuery,
  Paginated,
  Product,
  ProductDetail,
  ProductInput,
  ProductListRow,
  ProductStatus,
} from '@/types'

export interface ProductFilter extends ListQuery {
  categoryId?: number
  status?: ProductStatus
  location?: 'gudang' | 'pasar'
}

export interface ProductService {
  list(filter: ProductFilter): Promise<Paginated<ProductListRow>>
  get(id: number): Promise<ProductDetail>
  create(input: ProductInput): Promise<Product>
  update(id: number, input: ProductInput): Promise<Product>
  setStatus(id: number, status: ProductStatus): Promise<Product>
  remove(id: number): Promise<void>
}

function unitName(unitId: number): string {
  return units.find((u) => u.id === unitId)?.abbreviation ?? '?'
}

function categoryName(categoryId: number): string {
  return categories.find((c) => c.id === categoryId)?.name ?? '—'
}

function baseSellingPrice(productId: number, baseUnitId: number): number | null {
  const price = productPrices.find(
    (p) =>
      p.productId === productId &&
      p.unitId === baseUnitId &&
      p.priceType === 'sale' &&
      (p.effectiveDate ?? '') <= '2026-12-31',
  )
  return price ? price.amount : null
}

function validate(input: ProductInput, excludeId?: number): void {
  const sku = input.sku.trim()
  if (!sku) throw new Error('SKU wajib diisi.')
  if (products.some((p) => p.sku.toLowerCase() === sku.toLowerCase() && p.id !== excludeId)) {
    throw new Error('SKU sudah digunakan produk lain.')
  }
  if (!input.name.trim()) throw new Error('Nama produk wajib diisi.')
  if (!categories.some((c) => c.id === input.categoryId)) {
    throw new Error('Kategori tidak valid.')
  }
  if (!units.some((u) => u.id === input.baseUnitId)) {
    throw new Error('Satuan dasar tidak valid.')
  }
  if (input.minimumStock < 0) throw new Error('Stok minimum tidak boleh negatif.')

  const base = input.units.find((u) => u.unitId === input.baseUnitId)
  if (!base) throw new Error('Satuan dasar harus terdaftar pada satuan produk dengan faktor 1.')
  if (base.conversionFactor !== 1) {
    throw new Error('Faktor konversi satuan dasar harus tepat 1.')
  }
  for (const u of input.units) {
    if (u.conversionFactor <= 0) throw new Error('Faktor konversi harus lebih besar dari nol.')
  }
  for (const p of input.prices) {
    if (p.amount < 0) throw new Error('Harga tidak boleh negatif.')
  }
}

class MockProductService implements ProductService {
  async list(filter: ProductFilter): Promise<Paginated<ProductListRow>> {
    await delay()
    const rows: ProductListRow[] = products.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      categoryId: p.categoryId,
      categoryName: categoryName(p.categoryId),
      baseUnit: unitName(p.baseUnitId),
      availableStock: stockBalances[p.id] ?? 0,
      defaultSellingPrice: baseSellingPrice(p.id, p.baseUnitId),
      minimumStock: p.minimumStock,
      status: p.status,
    }))
    return paginate(
      rows.filter(
        (r) =>
          (filter.categoryId ? r.categoryId === filter.categoryId : true) &&
          (filter.status ? r.status === filter.status : true) &&
          (matches(r.name, filter.search) || matches(r.sku, filter.search)),
      ),
      filter,
    )
  }

  async get(id: number): Promise<ProductDetail> {
    await delay()
    const product = products.find((p) => p.id === id)
    if (!product) throw new Error('Produk tidak ditemukan.')
    return {
      product: { ...product },
      units: productUnits.filter((u) => u.productId === id).map((u) => ({ ...u })),
      prices: productPrices.filter((p) => p.productId === id).map((p) => ({ ...p })),
      stock: stockBalances[id] ?? 0,
    }
  }

  async create(input: ProductInput): Promise<Product> {
    await delay()
    validate(input)
    const product: Product = {
      id: nextId('product'),
      sku: input.sku.trim(),
      name: input.name.trim(),
      categoryId: input.categoryId,
      baseUnitId: input.baseUnitId,
      minimumStock: input.minimumStock,
      description: input.description?.trim() || undefined,
      status: input.status,
    }
    products.push(product)
    stockBalances[product.id] = 0
    for (const u of input.units) {
      productUnits.push({ id: nextId('productUnit'), productId: product.id, unitId: u.unitId, conversionFactor: u.conversionFactor })
    }
    for (const p of input.prices) {
      productPrices.push({ id: nextId('productPrice'), productId: product.id, unitId: p.unitId, priceType: p.priceType, amount: p.amount, effectiveDate: '2026-12-08' })
    }
    return { ...product }
  }

  async update(id: number, input: ProductInput): Promise<Product> {
    await delay()
    const product = products.find((p) => p.id === id)
    if (!product) throw new Error('Produk tidak ditemukan.')
    validate(input, id)
    product.sku = input.sku.trim()
    product.name = input.name.trim()
    product.categoryId = input.categoryId
    product.baseUnitId = input.baseUnitId
    product.minimumStock = input.minimumStock
    product.description = input.description?.trim() || undefined
    product.status = input.status

    // Replace units & prices configuration (prices remain snapshots on
    // historical transactions, which are untouched here).
    for (let i = productUnits.length - 1; i >= 0; i--) {
      if (productUnits[i]!.productId === id) productUnits.splice(i, 1)
    }
    for (const u of input.units) {
      productUnits.push({ id: nextId('productUnit'), productId: id, unitId: u.unitId, conversionFactor: u.conversionFactor })
    }
    for (let i = productPrices.length - 1; i >= 0; i--) {
      if (productPrices[i]!.productId === id) productPrices.splice(i, 1)
    }
    for (const p of input.prices) {
      productPrices.push({ id: nextId('productPrice'), productId: id, unitId: p.unitId, priceType: p.priceType, amount: p.amount, effectiveDate: '2026-12-08' })
    }
    return { ...product }
  }

  async setStatus(id: number, status: ProductStatus): Promise<Product> {
    await delay()
    const product = products.find((p) => p.id === id)
    if (!product) throw new Error('Produk tidak ditemukan.')
    product.status = status
    return { ...product }
  }

  async remove(id: number): Promise<void> {
    await delay()
    const idx = products.findIndex((p) => p.id === id)
    if (idx === -1) throw new Error('Produk tidak ditemukan.')
    products.splice(idx, 1)
    delete stockBalances[id]
    for (let i = productUnits.length - 1; i >= 0; i--) {
      if (productUnits[i]!.productId === id) productUnits.splice(i, 1)
    }
    for (let i = productPrices.length - 1; i >= 0; i--) {
      if (productPrices[i]!.productId === id) productPrices.splice(i, 1)
    }
  }
}

class ApiProductService implements ProductService {
  async list(filter: ProductFilter): Promise<Paginated<ProductListRow>> {
    const res = await apiRequest<{ items: ProductListRow[]; total: number; page: number; pageSize: number }>(
      '/api/products',
      {
        params: {
          search: filter.search, page: filter.page, page_size: filter.pageSize,
          category_id: filter.categoryId, status: filter.status,
          location: filter.location,
        },
      },
    )
    return { items: res.items, total: res.total, page: res.page, pageSize: res.pageSize }
  }

  async get(id: number): Promise<ProductDetail> {
    const res = await apiRequest<{ data: { product: Product & { costPrice?: number }; units: ProductDetail['units']; prices: ProductDetail['prices']; stock: number } }>(`/api/products/${id}`)
    return {
      product: {
        ...res.data.product,
        costPrice: res.data.product.costPrice,
      },
      units: res.data.units,
      prices: res.data.prices,
      stock: res.data.stock,
    }
  }

  async create(input: ProductInput): Promise<Product> {
    const res = await apiRequest<{ data: Product }>('/api/products', {
      method: 'POST',
      body: this.toBody(input),
    })
    return res.data
  }

  async update(id: number, input: ProductInput): Promise<Product> {
    const res = await apiRequest<{ data: Product }>(`/api/products/${id}`, {
      method: 'PUT',
      body: this.toBody(input),
    })
    return res.data
  }

  async setStatus(id: number, status: ProductStatus): Promise<Product> {
    const res = await apiRequest<{ data: Product }>(`/api/products/${id}/status`, {
      method: 'PATCH',
      body: { status },
    })
    return res.data
  }

  async remove(id: number): Promise<void> {
    await apiRequest(`/api/products/${id}`, { method: 'DELETE' })
  }

  private toBody(input: ProductInput) {
    return {
      sku: input.sku, name: input.name,
      category_id: input.categoryId, base_unit_id: input.baseUnitId,
      minimum_stock: input.minimumStock, description: input.description,
      status: input.status,
      ...(input.costPrice !== undefined ? { cost_price: input.costPrice } : {}),
      units: input.units.map((u) => ({ unit_id: u.unitId, conversion_factor: u.conversionFactor })),
      prices: input.prices.map((p) => ({ unit_id: p.unitId, price_type: p.priceType, amount: p.amount })),
    }
  }
}

export function getProductService(): ProductService {
  return env.useMock ? new MockProductService() : new ApiProductService()
}
