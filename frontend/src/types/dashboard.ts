/** Dashboard data shapes (PRD section 6.2). API PENDING. */

export type DashboardPeriod = 'today' | 'last7' | 'last30' | 'custom'

export interface DashboardRange {
  period: DashboardPeriod
  /** ISO date (yyyy-MM-dd), required for the custom period. */
  from?: string
  to?: string
}

export interface DashboardSummary {
  totalProducts: number
  /** Total available stock across products, in base units. */
  totalAvailableStock: number
  purchasesCount: number
  salesCount: number
  lowStockCount: number
  salesTotalAmount: number
  purchasesTotalAmount: number
  /** Stock movement totals for the selected range, base units. */
  movementIn: number
  movementOut: number
  movementAdjustment: number
  /** Laba penjualan rentang terpilih — hanya jika finance.view. */
  todayProfit?: number
  /** Total nilai persediaan (SUM qty * avg_cost) — hanya jika finance.view. */
  totalInventoryValue?: number
}

export interface DashboardRecentTransaction {
  id: number
  referenceNumber: string
  type: 'purchase' | 'sales' | 'adjustment'
  date: string
  party: string
  totalAmount: number
  status: string
}

export interface DashboardLowStockProduct {
  productId: number
  sku: string
  name: string
  availableStock: number
  baseUnit: string
  minimumStock: number
}
