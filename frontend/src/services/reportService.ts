/** reportService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { categories, customers, products, purchases, sales, stockBalances, suppliers, units } from '@/mocks/db'
import { delay } from '@/mocks/helpers'
import type { PurchaseReportRow, ReportFilter, SalesReportRow, StockRow } from '@/types'

export interface ReportService {
  stockReport(filter: ReportFilter): Promise<StockRow[]>
  purchaseReport(filter: ReportFilter): Promise<PurchaseReportRow[]>
  salesReport(filter: ReportFilter): Promise<SalesReportRow[]>
  valuationReport(): Promise<never>
  exportExcel(report: 'stock' | 'purchases' | 'sales', filter: ReportFilter): Promise<Blob>
}

function inRange(date: string, filter: ReportFilter): boolean {
  if (filter.dateFrom && date < filter.dateFrom) return false
  if (filter.dateTo && date > filter.dateTo) return false
  return true
}

class MockReportService implements ReportService {
  async stockReport(filter: ReportFilter): Promise<StockRow[]> {
    await delay()
    return products
      .filter((p) => (filter.categoryId ? p.categoryId === filter.categoryId : true))
      .filter((p) => (filter.productId ? p.id === filter.productId : true))
      .map((p) => {
        const available = stockBalances[p.id] ?? 0
        return {
          productId: p.id, sku: p.sku, name: p.name, categoryId: p.categoryId,
          categoryName: categories.find((c) => c.id === p.categoryId)?.name ?? '—',
          availableStock: available, baseUnit: units.find((u) => u.id === p.baseUnitId)?.abbreviation ?? '?',
          minimumStock: p.minimumStock,
          status: available <= p.minimumStock ? 'low' : 'normal',
        }
      })
  }

  async purchaseReport(filter: ReportFilter): Promise<PurchaseReportRow[]> {
    await delay()
    const rows: PurchaseReportRow[] = []
    for (const po of purchases) {
      if (po.status === 'DRAFT' || po.status === 'CANCELLED') continue
      if (!inRange(po.date, filter)) continue
      if (filter.supplierId && po.supplierId !== filter.supplierId) continue
      for (const item of po.items) {
        const product = products.find((p) => p.id === item.productId)
        if (filter.productId && item.productId !== filter.productId) continue
        if (filter.categoryId && product?.categoryId !== filter.categoryId) continue
        rows.push({
          date: po.date, purchaseNumber: po.purchaseNumber,
          supplierName: suppliers.find((s) => s.id === po.supplierId)?.name ?? '—',
          productName: product?.name ?? '—', quantity: item.quantity,
          unit: units.find((u) => u.id === item.unitId)?.abbreviation ?? '?',
          purchasePrice: item.purchasePrice, subtotal: item.subtotal,
        })
      }
    }
    return rows
  }

  async salesReport(filter: ReportFilter): Promise<SalesReportRow[]> {
    await delay()
    const rows: SalesReportRow[] = []
    for (const so of sales) {
      if (so.status !== 'COMPLETED') continue
      if (!inRange(so.date, filter)) continue
      if (filter.customerId && so.customerId !== filter.customerId) continue
      for (const item of so.items) {
        const product = products.find((p) => p.id === item.productId)
        if (filter.productId && item.productId !== filter.productId) continue
        if (filter.categoryId && product?.categoryId !== filter.categoryId) continue
        rows.push({
          date: so.date, salesNumber: so.salesNumber,
          customerName: customers.find((c) => c.id === so.customerId)?.name ?? '—',
          productName: product?.name ?? '—', quantity: item.quantity,
          unit: units.find((u) => u.id === item.unitId)?.abbreviation ?? '?',
          sellingPrice: item.sellingPrice, subtotal: item.subtotal,
        })
      }
    }
    return rows
  }

  async valuationReport(): Promise<never> {
    throw new Error(
      'Penilaian persediaan belum dikonfigurasi: metode costing belum disetujui (PRD 13.1).',
    )
  }

  async exportExcel(): Promise<Blob> {
    throw new Error('Export Excel memerlukan koneksi backend.')
  }
}

class ApiReportService implements ReportService {
  async stockReport(filter: ReportFilter): Promise<StockRow[]> {
    const res = await apiRequest<{ data: StockRow[] }>('/api/reports/stock', { params: this.toParams(filter) })
    return res.data
  }

  async purchaseReport(filter: ReportFilter): Promise<PurchaseReportRow[]> {
    const res = await apiRequest<{ data: PurchaseReportRow[] }>('/api/reports/purchases', { params: this.toParams(filter) })
    return res.data
  }

  async salesReport(filter: ReportFilter): Promise<SalesReportRow[]> {
    const res = await apiRequest<{ data: SalesReportRow[] }>('/api/reports/sales', { params: this.toParams(filter) })
    return res.data
  }

  async valuationReport(): Promise<never> {
    // Backend returns 503 until costing method is approved
    await apiRequest('/api/reports/valuation')
    throw new Error('Penilaian persediaan belum dikonfigurasi.')
  }

  async exportExcel(): Promise<Blob> {
    throw new Error('Export Excel via API PENDING.')
  }

  private toParams(filter: ReportFilter) {
    return {
      date_from: filter.dateFrom,
      date_to: filter.dateTo,
      category_id: filter.categoryId,
      supplier_id: filter.supplierId,
      customer_id: filter.customerId,
      product_id: filter.productId,
    }
  }
}

export function getReportService(): ReportService {
  return env.useMock ? new MockReportService() : new ApiReportService()
}
