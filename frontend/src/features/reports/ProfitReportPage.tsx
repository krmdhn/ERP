/** Laporan Laba Rugi per bulan — hanya untuk finance.view. */

import { useState } from 'react'
import { PageHeader } from '@/components/shared'
import { formatRupiah } from '@/lib'
import { useProfitReport } from '@/hooks/useReports'
import { ReportToolbar } from './ReportToolbar'
import { periodRange } from './periodRange'
import type { ReportFilter } from '@/types'
import type { ProfitMonthRow } from '@/services/reportService'

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'] as const

function formatMonth(ym: string): string {
  const parts = ym.split('-')
  const m = Number(parts[1]) - 1
  return `${MONTH_NAMES[m] ?? ym} ${parts[0]}`
}

function colorClass(v: number) {
  return v < 0 ? 'text-destructive-600' : 'text-success-700'
}

function fmt(v: number) {
  return (v < 0 ? '−' : '') + formatRupiah(Math.abs(v))
}

function ProfitRow({ r }: { r: ProfitMonthRow }) {
  return (
    <tr className="hover:bg-neutral-50">
      <td className="px-4 py-2.5 font-medium">{formatMonth(r.month)}</td>
      <td className="px-4 py-2.5 text-right">{formatRupiah(r.revenue)}</td>
      <td className="px-4 py-2.5 text-right text-neutral-600">{formatRupiah(r.cogs)}</td>
      <td className={`px-4 py-2.5 text-right font-semibold ${colorClass(r.profit)}`}>{fmt(r.profit)}</td>
      <td className="px-4 py-2.5 text-right text-neutral-600">{formatRupiah(r.expenses)}</td>
      <td className={`px-4 py-2.5 text-right font-bold ${colorClass(r.netProfit)}`}>{fmt(r.netProfit)}</td>
      <td className="px-4 py-2.5 text-right text-neutral-400 text-xs">
        {r.noModalCount > 0
          ? `${formatRupiah(r.noModalRevenue)} (${r.noModalCount})`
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
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Laba Rugi"
        description="Laba bersih per bulan setelah dikurangi biaya operasional."
      />
      <ReportToolbar
        report="profit"
        filter={filter}
        onChange={(patch) => setFilter((prev) => ({ ...prev, ...patch }))}
        showPeriodButtons
        hideProductCategory
      />

      {/* Tabel per bulan */}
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
                <th className="px-4 py-3 text-right">HPP</th>
                <th className="px-4 py-3 text-right font-semibold">Laba Kotor</th>
                <th className="px-4 py-3 text-right">Biaya</th>
                <th className="px-4 py-3 text-right font-bold">Laba Bersih</th>
                <th className="px-4 py-3 text-right text-neutral-400">Tanpa Modal</th>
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
                <td className={`px-4 py-3 text-right text-base ${colorClass(data.totalProfit)}`}>{fmt(data.totalProfit)}</td>
                <td className="px-4 py-3 text-right text-neutral-600">{formatRupiah(data.totalExpenses)}</td>
                <td className={`px-4 py-3 text-right text-base font-bold ${colorClass(data.totalNetProfit)}`}>{fmt(data.totalNetProfit)}</td>
                <td className="px-4 py-3" />
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {/* Rincian biaya per kategori */}
      {data && Object.keys(data.expensesByCategory).length > 0 && (
        <div className="rounded-lg border border-neutral-200 bg-white">
          <h3 className="border-b border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-900">
            Rincian Biaya per Kategori
          </h3>
          <table className="w-full text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                <th className="px-4 py-2.5 text-left">Kategori</th>
                <th className="px-4 py-2.5 text-right">Jumlah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {Object.entries(data.expensesByCategory)
                .sort(([, a], [, b]) => b - a)
                .map(([cat, amount]) => (
                  <tr key={cat} className="hover:bg-neutral-50">
                    <td className="px-4 py-2.5 font-medium">{cat}</td>
                    <td className="px-4 py-2.5 text-right">{formatRupiah(amount)}</td>
                  </tr>
                ))}
            </tbody>
            <tfoot className="border-t-2 border-neutral-300 bg-neutral-50 font-semibold">
              <tr>
                <td className="px-4 py-2.5">Total Biaya</td>
                <td className="px-4 py-2.5 text-right">{formatRupiah(data.totalExpenses)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  )
}
