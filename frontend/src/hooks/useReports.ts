/** Report hooks. Export Excel via backend (API PENDING). */

import { useMutation, useQuery } from '@tanstack/react-query'
import { getReportService } from '@/services'
import type { ReportFilter } from '@/types'

export function useStockReport(filter: ReportFilter) {
  return useQuery({
    queryKey: ['reports', 'stock', filter],
    queryFn: () => getReportService().stockReport(filter),
  })
}

export function usePurchaseReport(filter: ReportFilter) {
  return useQuery({
    queryKey: ['reports', 'purchases', filter],
    queryFn: () => getReportService().purchaseReport(filter),
  })
}

export function useSalesReport(filter: ReportFilter) {
  return useQuery({
    queryKey: ['reports', 'sales', filter],
    queryFn: () => getReportService().salesReport(filter),
  })
}

export function useValuationReport() {
  return useQuery({
    queryKey: ['reports', 'valuation'],
    queryFn: () => getReportService().valuationReport(),
    retry: false,
  })
}

export function useExportReport() {
  return useMutation({
    mutationFn: ({
      report,
      filter,
    }: {
      report: 'stock' | 'purchases' | 'sales'
      filter: ReportFilter
    }) => getReportService().exportExcel(report, filter),
  })
}
