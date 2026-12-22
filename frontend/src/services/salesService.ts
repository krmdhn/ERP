/** salesService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { customers, movements, productPrices, productUnits, products, sales, stockBalances, units, nextId, nextNumber } from '@/mocks/db'
import { delay, matches, paginate } from '@/mocks/helpers'
import type {
  ListQuery, Paginated, SalesDetail, SalesInput,
  SalesListRow, SalesOrder, SalesStatus, User,
} from '@/types'

export interface SalesService {
  list(query: ListQuery, status?: SalesStatus, location?: string): Promise<Paginated<SalesListRow>>
  get(id: number): Promise<SalesDetail>
  create(input: SalesInput, createdBy: User): Promise<SalesOrder>
  post(id: number, user: User): Promise<SalesOrder>
  cancel(id: number, user: User): Promise<SalesOrder>
}

/* ------------------------------------------------------------------ mock */

function unitAbbr(unitId: number): string {
  return units.find((u) => u.id === unitId)?.abbreviation ?? '?'
}

class MockSalesService implements SalesService {
  async list(query: ListQuery, status?: SalesStatus, location?: string): Promise<Paginated<SalesListRow>> {
    await delay()
    return paginate(
      sales
        .filter((so) => (status ? so.status === status : true))
        .filter((so) => (location ? (so as any).location === location : true))
        .filter((so) => matches(so.salesNumber, query.search))
        .map((so) => ({
          id: so.id, salesNumber: so.salesNumber, date: so.date,
          customerName: customers.find((c) => c.id === so.customerId)?.name ?? '—',
          location: (so as any).location ?? 'gudang',
          totalItems: so.items.length,
          totalAmount: so.items.reduce((sum, i) => sum + i.subtotal, 0),
          status: so.status, createdBy: so.createdBy,
        })),
      query,
    )
  }

  async get(id: number): Promise<SalesDetail> {
    await delay()
    const so = sales.find((s) => s.id === id)
    if (!so) throw new Error('Transaksi penjualan tidak ditemukan.')
    return {
      ...so,
      customerName: customers.find((c) => c.id === so.customerId)?.name ?? '—',
      location: (so as any).location ?? 'gudang',
      items: so.items.map((item) => ({
        ...item,
        productName: products.find((p) => p.id === item.productId)?.name ?? '—',
        unit: unitAbbr(item.unitId),
      })),
    }
  }

  async create(input: SalesInput, createdBy: User): Promise<SalesOrder> {
    await delay()
    if (!customers.some((c) => c.id === input.customerId)) throw new Error('Pelanggan tidak valid.')
    if (input.items.length === 0) throw new Error('Minimal satu item produk diperlukan.')

    const items = input.items.map((item) => {
      const product = products.find((p) => p.id === item.productId)
      if (!product) throw new Error('Produk tidak valid.')
      const pu = productUnits.find((u) => u.productId === item.productId && u.unitId === item.unitId)
      if (!pu) throw new Error(`Satuan tidak terdaftar untuk produk ${product.name}.`)

      // ── MOCK price authority: resolve from productPrices ──
      const priceRecord = productPrices
        .filter(
          (pp) =>
            pp.productId === item.productId &&
            pp.unitId === item.unitId &&
            pp.priceType === 'sale' &&
            pp.effectiveDate <= input.date,
        )
        .sort((a, b) => b.effectiveDate.localeCompare(a.effectiveDate))[0]

      if (!priceRecord) {
        throw new Error(
          `Harga jual belum dikonfigurasi untuk produk ${product.name} dengan satuan yang dipilih.`,
        )
      }

      return {
        productId: item.productId, unitId: item.unitId, conversionFactor: pu.conversionFactor,
        quantity: item.quantity, sellingPrice: priceRecord.amount,
        subtotal: item.quantity * priceRecord.amount,
      }
    })

    if (input.post) {
      for (const item of items) {
        const baseQty = item.quantity * item.conversionFactor
        const available = stockBalances[item.productId] ?? 0
        if (baseQty > available) {
          const name = products.find((p) => p.id === item.productId)?.name ?? 'Produk'
          throw new Error(`Stok ${name} tidak mencukupi (tersedia ${available} satuan dasar).`)
        }
      }
    }

    const so: SalesOrder = {
      id: nextId('sales'), salesNumber: nextNumber('SO', sales.length),
      customerId: input.customerId ?? 0, date: input.date,
      status: input.post ? 'COMPLETED' : 'DRAFT',
      items, totalAmount: items.reduce((sum, i) => sum + i.subtotal, 0),
      createdBy: createdBy.name,
    }
    sales.unshift(so)

    if (input.post) {
      for (const item of items) {
        const baseQty = item.quantity * item.conversionFactor
        stockBalances[item.productId] = (stockBalances[item.productId] ?? 0) - baseQty
        movements.unshift({
          id: nextId('movement'), referenceNumber: so.salesNumber,
          productId: item.productId, movementType: 'OUT',
          quantity: item.quantity, unitId: item.unitId, conversionFactor: item.conversionFactor,
          quantityBase: baseQty, createdAt: new Date().toISOString(), createdBy: createdBy.name,
        })
      }
    }
    return { ...so }
  }

  async post(id: number, user: User): Promise<SalesOrder> {
    await delay()
    const so = sales.find((s) => s.id === id)
    if (!so) throw new Error('Transaksi tidak ditemukan.')
    if (so.status !== 'DRAFT') throw new Error('Hanya draft yang bisa diposting.')
    for (const item of so.items) {
      const baseQty = item.quantity * item.conversionFactor
      const available = stockBalances[item.productId] ?? 0
      if (baseQty > available) {
        const name = products.find((p) => p.id === item.productId)?.name ?? 'Produk'
        throw new Error(`Stok ${name} tidak mencukupi (tersedia ${available} satuan dasar).`)
      }
    }
    for (const item of so.items) {
      const baseQty = item.quantity * item.conversionFactor
      stockBalances[item.productId] = (stockBalances[item.productId] ?? 0) - baseQty
      movements.unshift({
        id: nextId('movement'), referenceNumber: so.salesNumber,
        productId: item.productId, movementType: 'OUT',
        quantity: item.quantity, unitId: item.unitId, conversionFactor: item.conversionFactor,
        quantityBase: baseQty, createdAt: new Date().toISOString(), createdBy: user.name,
      })
    }
    so.status = 'COMPLETED'
    return { ...so }
  }

  async cancel(id: number, _user: User): Promise<SalesOrder> {
    await delay()
    const so = sales.find((s) => s.id === id)
    if (!so) throw new Error('Transaksi tidak ditemukan.')
    if (so.status !== 'DRAFT') throw new Error('Hanya draft yang bisa dibatalkan.')
    so.status = 'CANCELLED'
    return { ...so }
  }
}

/* ------------------------------------------------------------------- api */

class ApiSalesService implements SalesService {
  async list(query: ListQuery, status?: SalesStatus, location?: string): Promise<Paginated<SalesListRow>> {
    const res = await apiRequest<{ items: SalesListRow[]; total: number; page: number; pageSize: number }>(
      '/api/sales',
      { params: { search: query.search, page: query.page, page_size: query.pageSize, status, location } },
    )
    return { items: res.items, total: res.total, page: res.page, pageSize: res.pageSize }
  }

  async get(id: number): Promise<SalesDetail> {
    const res = await apiRequest<{ data: SalesDetail }>(`/api/sales/${id}`)
    return res.data
  }

  async create(input: SalesInput, _createdBy: User): Promise<SalesOrder> {
    const res = await apiRequest<{ data: SalesOrder }>('/api/sales', {
      method: 'POST',
      body: {
        ...(input.customerId ? { customer_id: input.customerId } : {}),
        customer_name: input.customerName || undefined,
        date:     input.date,
        notes:    input.notes,
        location: input.location ?? 'gudang',
        post:     input.post,
        items: input.items.map((i) => ({
          product_id: i.productId,
          unit_id:    i.unitId,
          quantity:   i.quantity,
        })),
      },
    })
    return res.data
  }

  async post(id: number, _user: User): Promise<SalesOrder> {
    const res = await apiRequest<{ data: SalesOrder }>(`/api/sales/${id}/post`, { method: 'POST' })
    return res.data
  }

  async cancel(id: number, _user: User): Promise<SalesOrder> {
    const res = await apiRequest<{ data: SalesOrder }>(`/api/sales/${id}/cancel`, { method: 'POST' })
    return res.data
  }
}

export function getSalesService(): SalesService {
  return env.useMock ? new MockSalesService() : new ApiSalesService()
}
