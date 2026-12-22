/** Laporan Laba Rugi per bulan — hanya untuk finance.view. */

import { useState } from 'react'
import { PageHeader } from '@/components/shared'
import { formatRupiah } from '@/lib'
import { useProfitReport } from '@/hooks/useReports'
import { ReportToolbar, periodRange } from './ReportToolbar'
import type { ReportFilter } from '@/types'
import type { ProfitMonthRow } from '@/services/reportService'

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'] as const

function formatMonth(ym: string): string {
  const parts = ym.split('-')
  const m = Number(parts[1]) - 1
  return `${MONTH_NAMES[m] ?? ym} ${parts[0]}`
}

function ProfitRow({ r }: { r: ProfitMonthRow }) {
  return (
    <tr className="hover:bg-neutral-50">
      <td className="px-4 py-2.5 font-medium">{formatMonth(r.month)}</td>
      <td className="px-4 py-2.5 text-right">{formatRupiah(r.revenue)}</td>
      <td className="px-4 py-2.5 text-right text-neutral-600">{formatRupiah(r.cogs)}</td>
      <td className={`px-4 py-2.5 text-right font-semibold ${r.profit < 0 ? 'text-destructive-600' : 'text-success-700'}`}>
        {r.profit < 0 ? '−' : ''}{formatRupiah(Math.abs(r.profit))}
      </td>
      <td className="px-4 py-2.5 text-right text-neutral-400 text-xs">
        {r.noModalCount > 0
          ? `${formatRupiah(r.noModalRevenue)} (${r.noModalCount} item)`
          : '—'}
      </td>
    </tr>
  )
}

export function ProfitReportPage() {
  const [filter, setFilter] = useState<ReportFilter>(() => periodRange(1))
  const query = useProfitReport(filter)
  const data  = query.data

  return (
    <div>
      <PageHeader
        title="Laba Rugi"
        description="Laba/rugi kotor per bulan dari penjualan yang diposting."
      />
      <ReportToolbar
        report="profit"
        filter={filter}
        onChange={(patch) => setFilter((prev) => ({ ...prev, ...patch }))}
        showPeriodButtons
      />

      <div className="rounded-lg border border-neutral-200 bg-white overflow-x-auto">
        {query.isPending ? (
          <p className="p-6 text-sm text-neutral-500">Memuat…</p>
        ) : query.isError ? (
          <p className="p-6 text-sm text-destructive-600">
            {query.error instanceof Error ? query.error.message : 'Gagal memuat laporan.'}
          </p>
        ) : !data || data.rows.length === 0 ? (
          <p className="p-6 text-sm text-neutral-500">Tidak ada data untuk periode ini.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-3 text-left">Bulan</th>
                <th className="px-4 py-3 text-right">Penjualan</th>
                <th className="px-4 py-3 text-right">Modal</th>
                <th className="px-4 py-3 text-right font-semibold">Laba / Rugi</th>
                <th className="px-4 py-3 text-right text-neutral-400">Penjualan Tanpa Modal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {data.rows.map((r) => <ProfitRow key={r.month} r={r} />)}
            </tbody>
            <tfoot className="border-t-2 border-neutral-300 bg-neutral-50 font-semibold">
              <tr>
                <td className="px-4 py-3">Total</td>
                <td className="px-4 py-3 text-right">{formatRupiah(data.totalRevenue)}</td>
                <td className="px-4 py-3 text-right text-neutral-600">{formatRupiah(data.totalCogs)}</td>
                <td className={`px-4 py-3 text-right text-base ${data.totalProfit < 0 ? 'text-destructive-600' : 'text-success-700'}`}>
                  {data.totalProfit < 0 ? '−' : ''}{formatRupiah(Math.abs(data.totalProfit))}
                </td>
                <td className="px-4 py-3" />
              </tr>
            </tfoot>
          </table>
        )}
      </div>
    </div>
  )
}
