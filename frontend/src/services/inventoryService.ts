/** inventoryService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import {
  adjustments,
  categories,
  movements,
  products,
  stockBalances,
  units,
  nextId,
  nextNumber,
} from '@/mocks/db'
import { delay, matches, paginate } from '@/mocks/helpers'
import type {
  AdjustmentInput,
  ListQuery,
  MarketTransferInput,
  MovementFilter,
  MovementRow,
  Paginated,
  StockAdjustment,
  StockFilter,
  StockInInput,
  StockRow,
  User,
} from '@/types'

export interface InventoryService {
  stockRows(filter: StockFilter): Promise<Paginated<StockRow>>
  movementRows(filter: MovementFilter): Promise<Paginated<MovementRow>>
  adjustments(query: ListQuery): Promise<Paginated<StockAdjustment>>
  stockIn(input: StockInInput, actor: User): Promise<{ referenceNumber: string }>
  createAdjustment(input: AdjustmentInput, actor: User): Promise<StockAdjustment>
  marketTransfer(input: MarketTransferInput): Promise<{ referenceNumber: string }>
}

// ── Mock ──────────────────────────────────────────────────────────────────────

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
          availableStock: available,
          marketStock: 0,
          baseUnit: unitAbbr(p.baseUnitId),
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

  async stockIn(input: StockInInput, actor: User): Promise<{ referenceNumber: string }> {
    await delay()
    const unit = units.find((u) => u.id === input.unitId)
    const FACTOR: Record<string, number> = { pcs: 1, lusin: 12, kodi: 20 }
    const factor = unit ? (FACTOR[unit.abbreviation] ?? 1) : 1
    const quantityBase = input.quantity * factor

    stockBalances[input.productId] = (stockBalances[input.productId] ?? 0) + quantityBase

    const today = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const ref = `BM-${today}-${String(nextId('stockin')).slice(-3).padStart(3, '0')}`

    movements.unshift({
      id: nextId('movement'),
      referenceNumber: ref,
      productId: input.productId,
      movementType: 'IN',
      quantity: input.quantity,
      unitId: input.unitId,
      conversionFactor: factor,
      quantityBase,
      createdAt: new Date().toISOString(),
      createdBy: actor.name,
    })

    return { referenceNumber: ref }
  }

  async createAdjustment(input: AdjustmentInput, actor: User): Promise<StockAdjustment> {
    await delay()
    const product = products.find((p) => p.id === input.productId)
    if (!product) throw new Error('Produk tidak valid.')
    if (!input.reason.trim()) throw new Error('Alasan koreksi wajib diisi.')
    if (input.physicalCount < 0) throw new Error('Jumlah fisik tidak boleh negatif.')
    const current = stockBalances[input.productId] ?? 0
    const adj: StockAdjustment = {
      id: nextId('adjustment'), productId: input.productId,
      currentSystemStock: current, physicalCount: input.physicalCount,
      difference: input.physicalCount - current, reason: input.reason.trim(),
      description: input.description?.trim() || undefined, status: 'approved',
      requestedBy: actor.name, reviewedBy: actor.name,
      createdAt: new Date().toISOString(),
    }
    // Apply immediately
    stockBalances[input.productId] = input.physicalCount
    adjustments.unshift(adj)
    movements.unshift({
      id: nextId('movement'),
      referenceNumber: nextNumber('ADJ', movements.filter((m) => m.movementType === 'ADJUSTMENT').length),
      productId: input.productId, movementType: 'ADJUSTMENT',
      quantity: Math.abs(adj.difference), unitId: product.baseUnitId,
      conversionFactor: 1, quantityBase: adj.difference,
      createdAt: new Date().toISOString(), createdBy: actor.name,
    })
    return { ...adj }
  }

  async marketTransfer(_input: MarketTransferInput): Promise<{ referenceNumber: string }> {
    throw new Error('Pindah ke Pasar hanya tersedia dengan koneksi backend (tidak di mode demo).')
  }
}

// ── Real API ──────────────────────────────────────────────────────────────────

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

  async stockIn(input: StockInInput, _actor: User): Promise<{ referenceNumber: string }> {
    const res = await apiRequest<{ referenceNumber: string }>('/api/inventory/stock-in', {
      method: 'POST',
      body: {
        product_id:  input.productId,
        unit_id:     input.unitId,
        quantity:    input.quantity,
        cost_price:  input.costPrice,
        supplier_id: input.supplierId,
        notes:       input.notes,
        price_pcs:   input.pricePcs,
        price_lusin: input.priceLusin,
        price_kodi:  input.priceKodi,
      },
    })
    return { referenceNumber: res.referenceNumber }
  }

  async createAdjustment(input: AdjustmentInput, _actor: User): Promise<StockAdjustment> {
    const res = await apiRequest<{ data: StockAdjustment }>('/api/inventory/adjustments', {
      method: 'POST',
      body: {
        product_id:     input.productId,
        physical_count: input.physicalCount,
        reason:         input.reason,
        description:    input.description,
      },
    })
    return res.data
  }

  async marketTransfer(input: MarketTransferInput): Promise<{ referenceNumber: string }> {
    const res = await apiRequest<{ referenceNumber: string }>('/api/inventory/market', {
      method: 'POST',
      body: {
        product_id: input.productId,
        unit_id:    input.unitId,
        quantity:   input.quantity,
        direction:  input.direction,
        notes:      input.notes,
      },
    })
    return { referenceNumber: res.referenceNumber }
  }
}

export function getInventoryService(): InventoryService {
  return env.useMock ? new MockInventoryService() : new ApiInventoryService()
}
