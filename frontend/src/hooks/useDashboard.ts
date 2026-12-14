/**
 * Dashboard data hooks (React Query server state, PRD section 3).
 */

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

export function useDashboardLowStock() {
  return useQuery({
    queryKey: ['dashboard', 'low-stock'],
    queryFn: () => getDashboardService().getLowStockProducts(),
  })
}
