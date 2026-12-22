export type DashboardPeriod = 'today' | 'last7' | 'last30' | 'custom'
export type DashboardLocation = 'gudang' | 'pasar'

export interface DashboardRange {
  period: DashboardPeriod
  from?: string
  to?: string
  location?: DashboardLocation
}

/** Gudang summary (location=gudang) */
export interface GudangSummary {
  location: 'gudang'
  totalProducts: number
  totalAvailableStock: number
  lowStockCount: number
  transferToMarketToday: number
  salesCount: number
  salesTotalAmount: number
  purchasesCount: number
  purchasesTotalAmount: number
  movementIn: number
  movementOut: number
  movementAdjustment: number
  /** finance.view only */
  todayProfit?: number
  /** finance.view only */
  totalInventoryValue?: number
}

/** Pasar summary (location=pasar) */
export interface PasarSummary {
  location: 'pasar'
  totalMarketStock: number
  salesCount: number
  salesTotalAmount: number
  /** finance.view only */
  todayProfit?: number
  /** finance.view only */
  totalMarketValue?: number
}

export type DashboardSummary = GudangSummary | PasarSummary

export interface DashboardRecentTransaction {
  id: number
  referenceNumber: string
  type: 'purchase' | 'sales' | 'adjustment'
  date: string
  party: string
  totalAmount: number
  status: string
  location?: string
}

export interface DashboardLowStockProduct {
  productId: number
  sku: string
  name: string
  availableStock: number
  baseUnit: string
  minimumStock: number
}

export interface MarketStockRow {
  productId: number
  sku: string
  name: string
  categoryName: string
  marketStock: number
  baseUnit: string
  /** finance.view only */
  marketAvgCost?: number
}
