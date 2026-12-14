/** dashboardService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { DEMO_DASHBOARD, DEMO_RECENT, DEMO_LOW_STOCK } from '@/mocks/dashboard'
import type {
  DashboardLowStockProduct,
  DashboardRange,
  DashboardRecentTransaction,
  DashboardSummary,
} from '@/types/dashboard'

export interface DashboardService {
  getSummary(range: DashboardRange): Promise<DashboardSummary>
  getRecentTransactions(range: DashboardRange): Promise<DashboardRecentTransaction[]>
  getLowStockProducts(): Promise<DashboardLowStockProduct[]>
}

class MockDashboardService implements DashboardService {
  async getSummary(range: DashboardRange): Promise<DashboardSummary> {
    await new Promise((r) => setTimeout(r, 250))
    return { ...DEMO_DASHBOARD[range.period] }
  }

  async getRecentTransactions(range: DashboardRange): Promise<DashboardRecentTransaction[]> {
    await new Promise((r) => setTimeout(r, 250))
    const limit = range.period === 'today' ? 2 : DEMO_RECENT.length
    return DEMO_RECENT.slice(0, limit)
  }

  async getLowStockProducts(): Promise<DashboardLowStockProduct[]> {
    await new Promise((r) => setTimeout(r, 250))
    return DEMO_LOW_STOCK.map((p) => ({ ...p }))
  }
}

function rangeParams(range: DashboardRange): Record<string, string | undefined> {
  return {
    period: range.period,
    from: range.from,
    to: range.to,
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
}

export function getDashboardService(): DashboardService {
  return env.useMock ? new MockDashboardService() : new ApiDashboardService()
}
