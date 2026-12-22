/** reportService — mock + real API adapter. */

import { env } from '@/config'
import { apiRequest } from '@/api'
import {
  categories,
  customers,
  products,
  sales,
  stockBalances,
  units,
} from '@/mocks/db'
import { delay } from '@/mocks/helpers'
import type { MovementRow, ReportFilter, SalesReportRow, StockRow } from '@/types'

// ── Types ─────────────────────────────────────────────────────────────────────

export type ReportName = 'stock' | 'movements' | 'sales' | 'profit'

export interface ProfitMonthRow {
  month: string
  revenue: number
  cogs: number
  profit: number
  expenses: number
  netProfit: number
  noModalCount: number
  noModalRevenue: number
  expensesByCategory: Record<string, number>
}

export interface ProfitReportResult {
  rows: ProfitMonthRow[]
  totalRevenue: number
  totalCogs: number
  totalProfit: number
  totalExpenses: number
  totalNetProfit: number
  expensesByCategory: Record<string, number>
}

export interface StockReportResult {
  rows: StockRow[]
  /** Sum inventoryValue — hanya hadir jika user punya finance.view. */
  totalInventoryValue?: number
}

export interface SalesReportResult {
  rows: SalesReportRow[]
  /** Total laba — hanya hadir jika user punya finance.view. */
  totalProfit?: number
}

export interface ReportService {
  stockReport(filter: ReportFilter): Promise<StockReportResult>
  movementsReport(filter: ReportFilter): Promise<MovementRow[]>
  salesReport(filter: ReportFilter): Promise<SalesReportResult>
  profitReport(filter: ReportFilter): Promise<ProfitReportResult>
  exportFile(report: ReportName, format: 'xlsx' | 'csv', filter: ReportFilter): Promise<Blob>
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function inRange(date: string, filter: ReportFilter): boolean {
  if (filter.dateFrom && date < filter.dateFrom) return false
  if (filter.dateTo && date > filter.dateTo) return false
  return true
}

// ── Mock ──────────────────────────────────────────────────────────────────────

class MockReportService implements ReportService {
  async stockReport(filter: ReportFilter): Promise<StockReportResult> {
    await delay()
    const rows: StockRow[] = products
      .filter((p) => (filter.categoryId ? p.categoryId === filter.categoryId : true))
      .filter((p) => (filter.productId  ? p.id === filter.productId           : true))
      .map((p) => {
        const available = stockBalances[p.id] ?? 0
        return {
          productId:     p.id,
          sku:           p.sku,
          name:          p.name,
          categoryId:    p.categoryId,
          categoryName:  categories.find((c) => c.id === p.categoryId)?.name ?? '—',
          availableStock: available,
          baseUnit:      units.find((u) => u.id === p.baseUnitId)?.abbreviation ?? '?',
          minimumStock:  p.minimumStock,
          status:        available <= p.minimumStock ? 'low' : 'normal',
        }
      })
    // Mock tidak punya data harga modal — field finance tidak disertakan.
    return { rows }
  }

  async movementsReport(filter: ReportFilter): Promise<MovementRow[]> {
    await delay()
    // Import from db lazily to avoid circular dep at module level
    const { movements } = await import('@/mocks/db')
    return movements
      .filter((m) => (filter.productId ? m.productId === filter.productId : true))
      .filter((m) => inRange(m.createdAt.slice(0, 10), filter))
      .map((m) => ({
        id:              m.id,
        referenceNumber: m.referenceNumber,
        productName:     products.find((p) => p.id === m.productId)?.name ?? '—',
        movementType:    m.movementType,
        quantity:        m.quantity,
        unit:            units.find((u) => u.id === m.unitId)?.abbreviation ?? '?',
        quantityBase:    m.quantityBase,
        createdAt:       m.createdAt,
        createdBy:       m.createdBy,
        description:     m.referenceNumber,
      }))
  }

  async salesReport(filter: ReportFilter): Promise<SalesReportResult> {
    await delay()
    const rows: SalesReportRow[] = []
    for (const so of sales) {
      if (so.status !== 'COMPLETED') continue
      if (!inRange(so.date, filter)) continue
      if (filter.customerId && so.customerId !== filter.customerId) continue
      if (filter.location && ((so as any).location ?? 'gudang') !== filter.location) continue
      for (const item of so.items) {
        const product = products.find((p) => p.id === item.productId)
        if (filter.productId  && item.productId !== filter.productId) continue
        if (filter.categoryId && product?.categoryId !== filter.categoryId) continue
        rows.push({
          date:          so.date,
          salesNumber:   so.salesNumber,
          customerName:  customers.find((c) => c.id === so.customerId)?.name ?? '—',
          location:      (so as any).location ?? 'gudang',
          locationLabel: (so as any).location === 'pasar' ? 'Terjual di Pasar' : 'Terjual di Gudang',
          productName:   product?.name ?? '—',
          quantity:      item.quantity,
          unit:          units.find((u) => u.id === item.unitId)?.abbreviation ?? '?',
          sellingPrice:  item.sellingPrice,
          subtotal:      item.subtotal,
        })
      }
    }
    // Mock tidak punya data harga modal — totalProfit tidak disertakan.
    return { rows }
  }

  async profitReport(_filter: ReportFilter): Promise<ProfitReportResult> {
    throw new Error('Laporan Laba Rugi memerlukan koneksi backend (tidak tersedia di mode demo).')
  }

  async exportFile(): Promise<Blob> {
    throw new Error('Export file memerlukan koneksi backend (tidak tersedia di mode demo).')
  }
}

// ── Real API ──────────────────────────────────────────────────────────────────

class ApiReportService implements ReportService {
  async stockReport(filter: ReportFilter): Promise<StockReportResult> {
    const res = await apiRequest<{ data: StockRow[]; totalInventoryValue?: number }>(
      '/api/reports/stock',
      { params: this.params(filter) },
    )
    return { rows: res.data, totalInventoryValue: res.totalInventoryValue }
  }

  async movementsReport(filter: ReportFilter): Promise<MovementRow[]> {
    const res = await apiRequest<{ data: MovementRow[] }>('/api/reports/movements', { params: this.params(filter) })
    return res.data
  }

  async salesReport(filter: ReportFilter): Promise<SalesReportResult> {
    const res = await apiRequest<{ data: SalesReportRow[]; totalProfit?: number }>(
      '/api/reports/sales',
      { params: this.params(filter) },
    )
    return { rows: res.data, totalProfit: res.totalProfit }
  }

  async profitReport(filter: ReportFilter): Promise<ProfitReportResult> {
    const res = await apiRequest<{ data: ProfitReportResult }>('/api/reports/profit', { params: this.params(filter) })
    return res.data
  }  /**
   * Unduh file export dari backend.
   * Gunakan native fetch (bukan apiRequest) agar bisa membaca Blob response.
   * credentials:'include' dikirim agar session cookie Sanctum disertakan.
   */
  async exportFile(report: ReportName, format: 'xlsx' | 'csv', filter: ReportFilter): Promise<Blob> {
    const base   = env.apiBaseUrl.replace(/\/+$/, '')
    const params = new URLSearchParams({ format, ...this.stringParams(filter) })
    const url    = `${base}/api/reports/${report}/export?${params.toString()}`

    // Ambil XSRF token dari cookie untuk header
    const xsrf = document.cookie
      .split('; ')
      .find((r) => r.startsWith('XSRF-TOKEN='))
      ?.split('=')[1]

    const headers: HeadersInit = { Accept: 'application/json' }
    if (xsrf) headers['X-XSRF-TOKEN'] = decodeURIComponent(xsrf)

    const res = await fetch(url, { credentials: 'include', headers })
    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`Export gagal (${res.status}): ${text.slice(0, 200)}`)
    }
    return res.blob()
  }

  private params(filter: ReportFilter): Record<string, string | number | boolean | undefined> {
    return {
      date_from:     filter.dateFrom,
      date_to:       filter.dateTo,
      category_id:   filter.categoryId,
      customer_id:   filter.customerId,
      customer_name: filter.customerName,
      product_id:    filter.productId,
      location:      filter.location,
    }
  }

  private stringParams(filter: ReportFilter): Record<string, string> {
    const out: Record<string, string> = {}
    if (filter.dateFrom)     out.date_from     = filter.dateFrom
    if (filter.dateTo)       out.date_to       = filter.dateTo
    if (filter.categoryId)   out.category_id   = String(filter.categoryId)
    if (filter.customerId)   out.customer_id   = String(filter.customerId)
    if (filter.customerName) out.customer_name = filter.customerName
    if (filter.productId)    out.product_id    = String(filter.productId)
    if (filter.location)     out.location      = filter.location
    return out
  }
}

export function getReportService(): ReportService {
  return env.useMock ? new MockReportService() : new ApiReportService()
}
