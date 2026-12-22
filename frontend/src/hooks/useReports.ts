/** Report hooks. */

import { useMutation, useQuery } from '@tanstack/react-query'
import { getReportService } from '@/services'
import type { ReportFilter } from '@/types'
import type {
  ProfitReportResult,
  ReportName,
  SalesReportResult,
  StockReportResult,
} from '@/services/reportService'

export function useStockReport(filter: ReportFilter) {
  return useQuery({
    queryKey: ['reports', 'stock', filter],
    queryFn: (): Promise<StockReportResult> => getReportService().stockReport(filter),
  })
}

export function useMovementsReport(filter: ReportFilter) {
  return useQuery({
    queryKey: ['reports', 'movements', filter],
    queryFn: () => getReportService().movementsReport(filter),
  })
}

export function useSalesReport(filter: ReportFilter) {
  return useQuery({
    queryKey: ['reports', 'sales', filter],
    queryFn: (): Promise<SalesReportResult> => getReportService().salesReport(filter),
  })
}

export function useProfitReport(filter: ReportFilter) {
  return useQuery({
    queryKey: ['reports', 'profit', filter],
    queryFn: (): Promise<ProfitReportResult> => getReportService().profitReport(filter),
  })
}

/**
 * Unduh file export dan langsung trigger browser download.
 * Tidak menyimpan blob di state — buat <a> sementara lalu buang.
 */
export function useExportReport() {
  return useMutation({
    mutationFn: async ({
      report,
      format,
      filter,
    }: {
      report: ReportName
      format: 'xlsx' | 'csv'
      filter: ReportFilter
    }) => {
      const blob = await getReportService().exportFile(report, format, filter)
      const ext  = format === 'csv' ? 'csv' : 'xlsx'
      const name = `laporan-${report}-${new Date().toISOString().slice(0, 10)}.${ext}`
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      a.href     = url
      a.download = name
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    },
  })
}
