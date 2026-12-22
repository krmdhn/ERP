import { apiRequest } from '@/api'
import { env } from '@/config'
import { DEMO_DASHBOARD, DEMO_RECENT, DEMO_LOW_STOCK, DEMO_MARKET_STOCK } from '@/mocks/dashboard'
import type {
  DashboardLowStockProduct,
  DashboardRange,
  DashboardRecentTransaction,
  DashboardSummary,
  MarketStockRow,
} from '@/types/dashboard'

export interface DashboardService {
  getSummary(range: DashboardRange): Promise<DashboardSummary>
  getRecentTransactions(range: DashboardRange): Promise<DashboardRecentTransaction[]>
  getLowStockProducts(): Promise<DashboardLowStockProduct[]>
  getMarketStock(): Promise<MarketStockRow[]>
}

class MockDashboardService implements DashboardService {
  async getSummary(range: DashboardRange): Promise<DashboardSummary> {
    await new Promise((r) => setTimeout(r, 250))
    const loc = range.location ?? 'gudang'
    return { ...DEMO_DASHBOARD[loc][range.period] }
  }
  async getRecentTransactions(range: DashboardRange): Promise<DashboardRecentTransaction[]> {
    await new Promise((r) => setTimeout(r, 250))
    const loc   = range.location ?? 'gudang'
    const items = DEMO_RECENT.filter((t) => loc === 'pasar' ? t.location === 'pasar' : t.location !== 'pasar')
    const limit = range.period === 'today' ? 2 : items.length
    return items.slice(0, limit)
  }
  async getLowStockProducts(): Promise<DashboardLowStockProduct[]> {
    await new Promise((r) => setTimeout(r, 250))
    return DEMO_LOW_STOCK.map((p) => ({ ...p }))
  }
  async getMarketStock(): Promise<MarketStockRow[]> {
    await new Promise((r) => setTimeout(r, 250))
    return DEMO_MARKET_STOCK.map((r) => ({ ...r }))
  }
}

function rangeParams(range: DashboardRange): Record<string, string | undefined> {
  return {
    period:   range.period,
    from:     range.from,
    to:       range.to,
    location: range.location,
  }
}

class ApiDashboardService implements DashboardService {
  async getSummary(range: DashboardRange): Promise<DashboardSummary> {
    const res = await apiRequest<{ data: DashboardSummary }>(
      '/api/dashboard/summary',
      { params: rangeParams(range) },
    )
    return res.data
  }
  async getRecentTransactions(range: DashboardRange): Promise<DashboardRecentTransaction[]> {
    const res = await apiRequest<{ data: DashboardRecentTransaction[] }>(
      '/api/dashboard/recent-transactions',
      { params: rangeParams(range) },
    )
    return res.data
  }
  async getLowStockProducts(): Promise<DashboardLowStockProduct[]> {
    const res = await apiRequest<{ data: DashboardLowStockProduct[] }>(
      '/api/dashboard/low-stock',
    )
    return res.data
  }
  async getMarketStock(): Promise<MarketStockRow[]> {
    const res = await apiRequest<{ data: MarketStockRow[] }>(
      '/api/dashboard/market-stock',
    )
    return res.data
  }
}

export function getDashboardService(): DashboardService {
  return env.useMock ? new MockDashboardService() : new ApiDashboardService()
}
