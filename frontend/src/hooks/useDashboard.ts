import { useQuery } from '@tanstack/react-query'
import { getDashboardService } from '@/services/dashboardService'
import type { DashboardRange } from '@/types/dashboard'

export function useDashboardSummary(range: DashboardRange) {
  return useQuery({
    queryKey: ['dashboard', 'summary', range],
    queryFn: () => getDashboardService().getSummary(range),
  })
}

export function useDashboardRecentTransactions(range: DashboardRange) {
  return useQuery({
    queryKey: ['dashboard', 'recent', range],
    queryFn: () => getDashboardService().getRecentTransactions(range),
  })
}

export function useDashboardLowStock(enabled = true) {
  return useQuery({
    queryKey: ['dashboard', 'low-stock'],
    queryFn: () => getDashboardService().getLowStockProducts(),
    refetchInterval: 60_000,
    enabled,
  })
}

export function useDashboardMarketStock(enabled = true) {
  return useQuery({
    queryKey: ['dashboard', 'market-stock'],
    queryFn: () => getDashboardService().getMarketStock(),
    refetchInterval: 60_000,
    enabled,
  })
}
