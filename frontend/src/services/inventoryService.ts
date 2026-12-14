/** inventoryService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { adjustments, categories, movements, products, stockBalances, units, nextId, nextNumber } from '@/mocks/db'
import { delay, matches, paginate } from '@/mocks/helpers'
import type {
  AdjustmentInput,
  ListQuery,
  MovementFilter,
  MovementRow,
  Paginated,
  StockAdjustment,
  StockFilter,
  StockRow,
  User,
} from '@/types'

export interface InventoryService {
  stockRows(filter: StockFilter): Promise<Paginated<StockRow>>
  movementRows(filter: MovementFilter): Promise<Paginated<MovementRow>>
  adjustments(query: ListQuery): Promise<Paginated<StockAdjustment>>
  createAdjustment(input: AdjustmentInput, requestedBy: User): Promise<StockAdjustment>
  approveAdjustment(id: number, reviewedBy: User): Promise<StockAdjustment>
  rejectAdjustment(id: number, reviewedBy: User): Promise<StockAdjustment>
}

/* ------------------------------------------------------------------ mock */

function unitAbbr(unitId: number): string {
  return units.find((u) => u.id === unitId)?.abbreviation ?? '?'
}

class MockInventoryService implements InventoryService {
  async stockRows(filter: StockFilter): Promise<Paginated<StockRow>> {
    await delay()
    const rows: StockRow[] = products
      .filter((p) => p.status === 'active')
      .filter((p) => (filter.productId ? p.id === filter.productId : true))
      .map((p) => {
        const available = stockBalances[p.id] ?? 0
        return {
          productId: p.id, sku: p.sku, name: p.name, categoryId: p.categoryId,
          categoryName: categories.find((c) => c.id === p.categoryId)?.name ?? '—',
          availableStock: available, baseUnit: unitAbbr(p.baseUnitId),
          minimumStock: p.minimumStock,
          status: available <= p.minimumStock ? 'low' : 'normal',
        }
      })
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

  async movementRows(filter: MovementFilter): Promise<Paginated<MovementRow>> {
    await delay()
    const rows: MovementRow[] = movements
      .filter((m) => (filter.productId ? m.productId === filter.productId : true))
      .filter((m) => (filter.movementType ? m.movementType === filter.movementType : true))
      .filter((m) => matches(m.referenceNumber, filter.reference))
      .filter((m) => {
        if (!filter.dateFrom && !filter.dateTo) return true
        const day = m.createdAt.slice(0, 10)
        if (filter.dateFrom && day < filter.dateFrom) return false
        if (filter.dateTo && day > filter.dateTo) return false
        return true
      })
      .map((m) => ({
        id: m.id, referenceNumber: m.referenceNumber,
        productName: products.find((p) => p.id === m.productId)?.name ?? '—',
        movementType: m.movementType, quantity: m.quantity, unit: unitAbbr(m.unitId),
        quantityBase: m.quantityBase, createdAt: m.createdAt, createdBy: m.createdBy,
        description: m.referenceNumber,
      }))
    return paginate(rows, filter)
  }

  async adjustments(query: ListQuery): Promise<Paginated<StockAdjustment>> {
    await delay()
    return paginate(adjustments.filter((a) => matches(a.reason, query.search)), query)
  }

  async createAdjustment(input: AdjustmentInput, requestedBy: User): Promise<StockAdjustment> {
    await delay()
    const product = products.find((p) => p.id === input.productId)
    if (!product) throw new Error('Produk tidak valid.')
    if (!input.reason.trim()) throw new Error('Alasan penyesuaian wajib diisi.')
    if (input.physicalCount < 0) throw new Error('Jumlah fisik tidak boleh negatif.')
    const current = stockBalances[input.productId] ?? 0
    const adj: StockAdjustment = {
      id: nextId('adjustment'), productId: input.productId,
      currentSystemStock: current, physicalCount: input.physicalCount,
      difference: input.physicalCount - current, reason: input.reason.trim(),
      description: input.description?.trim() || undefined, status: 'pending',
      requestedBy: requestedBy.name, createdAt: new Date().toISOString(),
    }
    adjustments.unshift(adj)
    return { ...adj }
  }

  async approveAdjustment(id: number, reviewedBy: User): Promise<StockAdjustment> {
    await delay()
    const adj = adjustments.find((a) => a.id === id)
    if (!adj) throw new Error('Penyesuaian tidak ditemukan.')
    if (adj.status !== 'pending') throw new Error('Penyesuaian sudah diproses.')
    if (adj.requestedBy === reviewedBy.name) throw new Error('Anda tidak dapat menyetujui pengajuan sendiri.')
    adj.status = 'approved'
    adj.reviewedBy = reviewedBy.name
    stockBalances[adj.productId] = adj.physicalCount
    movements.unshift({
      id: nextId('movement'),
      referenceNumber: nextNumber('ADJ', movements.filter((m) => m.movementType === 'ADJUSTMENT').length),
      productId: adj.productId, movementType: 'ADJUSTMENT',
      quantity: adj.difference, unitId: products.find((p) => p.id === adj.productId)?.baseUnitId ?? 1,
      conversionFactor: 1, quantityBase: adj.difference,
      createdAt: new Date().toISOString(), createdBy: reviewedBy.name,
    })
    return { ...adj }
  }

  async rejectAdjustment(id: number, reviewedBy: User): Promise<StockAdjustment> {
    await delay()
    const adj = adjustments.find((a) => a.id === id)
    if (!adj) throw new Error('Penyesuaian tidak ditemukan.')
    if (adj.status !== 'pending') throw new Error('Penyesuaian sudah diproses.')
    if (adj.requestedBy === reviewedBy.name) throw new Error('Anda tidak dapat memproses pengajuan sendiri.')
    adj.status = 'rejected'
    adj.reviewedBy = reviewedBy.name
    return { ...adj }
  }
}

/* ------------------------------------------------------------------- api */

class ApiInventoryService implements InventoryService {
  async stockRows(filter: StockFilter): Promise<Paginated<StockRow>> {
    const res = await apiRequest<{ items: StockRow[]; total: number; page: number; pageSize: number }>(
      '/api/inventory/stock',
      {
        params: {
          search: filter.search, page: filter.page, page_size: filter.pageSize,
          category_id: filter.categoryId, status: filter.status,
          product_id: filter.productId,
        },
      },
    )
    return { items: res.items, total: res.total, page: res.page, pageSize: res.pageSize }
  }

  async movementRows(filter: MovementFilter): Promise<Paginated<MovementRow>> {
    const res = await apiRequest<{ items: MovementRow[]; total: number; page: number; pageSize: number }>(
      '/api/inventory/movements',
      {
        params: {
          product_id: filter.productId, movement_type: filter.movementType,
          reference: filter.reference, date_from: filter.dateFrom, date_to: filter.dateTo,
          search: filter.search, page: filter.page, page_size: filter.pageSize,
        },
      },
    )
    return { items: res.items, total: res.total, page: res.page, pageSize: res.pageSize }
  }

  async adjustments(query: ListQuery): Promise<Paginated<StockAdjustment>> {
    const res = await apiRequest<{ items: StockAdjustment[]; total: number; page: number; pageSize: number }>(
      '/api/inventory/adjustments',
      { params: { search: query.search, page: query.page, page_size: query.pageSize } },
    )
    return { items: res.items, total: res.total, page: res.page, pageSize: res.pageSize }
  }

  async createAdjustment(input: AdjustmentInput, _requestedBy: User): Promise<StockAdjustment> {
    const res = await apiRequest<{ data: StockAdjustment }>('/api/inventory/adjustments', {
      method: 'POST',
      body: {
        product_id: input.productId, physical_count: input.physicalCount,
        reason: input.reason, description: input.description,
      },
    })
    return res.data
  }

  async approveAdjustment(id: number, _reviewedBy: User): Promise<StockAdjustment> {
    const res = await apiRequest<{ data: StockAdjustment }>(
      `/api/inventory/adjustments/${id}/approve`,
      { method: 'POST' },
    )
    return res.data
  }

  async rejectAdjustment(id: number, _reviewedBy: User): Promise<StockAdjustment> {
    const res = await apiRequest<{ data: StockAdjustment }>(
      `/api/inventory/adjustments/${id}/reject`,
      { method: 'POST' },
    )
    return res.data
  }
}

export function getInventoryService(): InventoryService {
  return env.useMock ? new MockInventoryService() : new ApiInventoryService()
}
