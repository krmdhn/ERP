/** purchaseService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { movements, productUnits, products, purchases, stockBalances, suppliers, units, nextId, nextNumber } from '@/mocks/db'
import { delay, matches, paginate } from '@/mocks/helpers'
import type {
  ListQuery, Paginated, PurchaseDetail, PurchaseInput,
  PurchaseListRow, PurchaseOrder, PurchaseStatus, User,
} from '@/types'

export interface PurchaseService {
  list(query: ListQuery, status?: PurchaseStatus): Promise<Paginated<PurchaseListRow>>
  get(id: number): Promise<PurchaseDetail>
  create(input: PurchaseInput, createdBy: User): Promise<PurchaseOrder>
  post(id: number, user: User): Promise<PurchaseOrder>
  receive(id: number, user: User): Promise<PurchaseOrder>
  cancel(id: number, user: User): Promise<PurchaseOrder>
}

/* ------------------------------------------------------------------ mock */

function conversionFactor(productId: number, unitId: number): number | null {
  const pu = productUnits.find((u) => u.productId === productId && u.unitId === unitId)
  return pu ? pu.conversionFactor : null
}

function unitAbbr(unitId: number): string {
  return units.find((u) => u.id === unitId)?.abbreviation ?? '?'
}

class MockPurchaseService implements PurchaseService {
  async list(query: ListQuery, status?: PurchaseStatus): Promise<Paginated<PurchaseListRow>> {
    await delay()
    return paginate(
      purchases
        .filter((po) => (status ? po.status === status : true))
        .filter((po) => matches(po.purchaseNumber, query.search))
        .map((po) => ({
          id: po.id, purchaseNumber: po.purchaseNumber, date: po.date,
          supplierName: suppliers.find((s) => s.id === po.supplierId)?.name ?? '—',
          totalItems: po.items.length,
          totalAmount: po.items.reduce((sum, i) => sum + i.subtotal, 0),
          status: po.status, createdBy: po.createdBy,
        })),
      query,
    )
  }

  async get(id: number): Promise<PurchaseDetail> {
    await delay()
    const po = purchases.find((p) => p.id === id)
    if (!po) throw new Error('Transaksi pembelian tidak ditemukan.')
    return {
      ...po,
      supplierName: suppliers.find((s) => s.id === po.supplierId)?.name ?? '—',
      items: po.items.map((item) => ({
        ...item,
        productName: products.find((p) => p.id === item.productId)?.name ?? '—',
        unit: unitAbbr(item.unitId),
      })),
    }
  }

  async create(input: PurchaseInput, createdBy: User): Promise<PurchaseOrder> {
    await delay()
    if (!suppliers.some((s) => s.id === input.supplierId)) throw new Error('Supplier tidak valid.')
    if (input.items.length === 0) throw new Error('Minimal satu item produk diperlukan.')
    const items = input.items.map((item) => {
      const product = products.find((p) => p.id === item.productId)
      if (!product) throw new Error('Produk tidak valid.')
      if (item.quantity <= 0) throw new Error('Jumlah harus lebih besar dari nol.')
      const factor = conversionFactor(item.productId, item.unitId)
      if (factor === null) throw new Error(`Satuan tidak terdaftar untuk produk ${product.name}.`)
      return {
        productId: item.productId, unitId: item.unitId, conversionFactor: factor,
        quantity: item.quantity, purchasePrice: item.purchasePrice,
        subtotal: item.quantity * item.purchasePrice,
      }
    })
    const po: PurchaseOrder = {
      id: nextId('purchase'),
      purchaseNumber: nextNumber('PO', purchases.length),
      supplierId: input.supplierId, date: input.date,
      status: input.post ? 'WAITING_RECEIPT' : 'DRAFT',
      items, totalAmount: items.reduce((sum, i) => sum + i.subtotal, 0),
      createdBy: createdBy.name,
    }
    purchases.unshift(po)
    return { ...po }
  }

  async post(id: number, _user: User): Promise<PurchaseOrder> {
    await delay()
    const po = purchases.find((p) => p.id === id)
    if (!po) throw new Error('Transaksi tidak ditemukan.')
    if (po.status !== 'DRAFT') throw new Error('Hanya draft yang bisa diposting.')
    po.status = 'WAITING_RECEIPT'
    return { ...po }
  }

  async receive(id: number, user: User): Promise<PurchaseOrder> {
    await delay()
    const po = purchases.find((p) => p.id === id)
    if (!po) throw new Error('Transaksi tidak ditemukan.')
    if (po.status !== 'WAITING_RECEIPT') throw new Error('Barang hanya bisa diterima untuk transaksi WAITING_RECEIPT.')
    for (const item of po.items) {
      const baseQty = item.quantity * item.conversionFactor
      stockBalances[item.productId] = (stockBalances[item.productId] ?? 0) + baseQty
      movements.unshift({
        id: nextId('movement'), referenceNumber: po.purchaseNumber,
        productId: item.productId, movementType: 'IN',
        quantity: item.quantity, unitId: item.unitId,
        conversionFactor: item.conversionFactor, quantityBase: baseQty,
        createdAt: new Date().toISOString(), createdBy: user.name,
      })
    }
    po.status = 'COMPLETED'
    return { ...po }
  }

  async cancel(id: number, _user: User): Promise<PurchaseOrder> {
    await delay()
    const po = purchases.find((p) => p.id === id)
    if (!po) throw new Error('Transaksi tidak ditemukan.')
    if (po.status === 'COMPLETED' || po.status === 'CANCELLED') {
      throw new Error('Transaksi ini tidak bisa dibatalkan.')
    }
    po.status = 'CANCELLED'
    return { ...po }
  }
}

/* ------------------------------------------------------------------- api */

class ApiPurchaseService implements PurchaseService {
  async list(query: ListQuery, status?: PurchaseStatus): Promise<Paginated<PurchaseListRow>> {
    const res = await apiRequest<{ items: PurchaseListRow[]; total: number; page: number; pageSize: number }>(
      '/api/purchases',
      { params: { search: query.search, page: query.page, page_size: query.pageSize, status } },
    )
    return { items: res.items, total: res.total, page: res.page, pageSize: res.pageSize }
  }

  async get(id: number): Promise<PurchaseDetail> {
    const res = await apiRequest<{ data: PurchaseDetail }>(`/api/purchases/${id}`)
    return res.data
  }

  async create(input: PurchaseInput, _createdBy: User): Promise<PurchaseOrder> {
    const res = await apiRequest<{ data: PurchaseOrder }>('/api/purchases', {
      method: 'POST',
      body: {
        supplier_id: input.supplierId, date: input.date,
        supplier_invoice_number: input.supplierInvoiceNumber,
        notes: input.notes, post: input.post,
        items: input.items.map((i) => ({
          product_id: i.productId, unit_id: i.unitId,
          quantity: i.quantity, purchase_price: i.purchasePrice,
        })),
      },
    })
    return res.data
  }

  async post(id: number, _user: User): Promise<PurchaseOrder> {
    const res = await apiRequest<{ data: PurchaseOrder }>(`/api/purchases/${id}/post`, { method: 'POST' })
    return res.data
  }

  async receive(id: number, _user: User): Promise<PurchaseOrder> {
    const res = await apiRequest<{ data: PurchaseOrder }>(`/api/purchases/${id}/receive`, { method: 'POST' })
    return res.data
  }

  async cancel(id: number, _user: User): Promise<PurchaseOrder> {
    const res = await apiRequest<{ data: PurchaseOrder }>(`/api/purchases/${id}/cancel`, { method: 'POST' })
    return res.data
  }
}

export function getPurchaseService(): PurchaseService {
  return env.useMock ? new MockPurchaseService() : new ApiPurchaseService()
}
