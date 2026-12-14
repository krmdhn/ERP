/**
 * Dashboard page (PRD section 6.2).
 *
 * - Every metric comes from the (mock) service layer; nothing random.
 * - Loading, empty and error states with retry are implemented.
 * - Period filters: today / last 7 / last 30 / custom range.
 * - No profit/margin KPIs (costing method not approved, PRD 13.1).
 */

import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  ClipboardCheck,
  Package,
  ShoppingCart,
  SlidersHorizontal,
} from 'lucide-react'
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  LoadingIndicator,
} from '@/components/ui'
import { formatNumberId, formatRupiah, formatDateTimeId } from '@/lib'
import { env } from '@/config'
import {
  useDashboardLowStock,
  useDashboardRecentTransactions,
  useDashboardSummary,
} from '@/hooks/useDashboard'
import type { DashboardPeriod, DashboardRange } from '@/types/dashboard'

const PERIOD_LABELS: Record<DashboardPeriod, string> = {
  today: 'Hari Ini',
  last7: '7 Hari Terakhir',
  last30: '30 Hari Terakhir',
  custom: 'Rentang Khusus',
}

function periodRange(period: DashboardPeriod): DashboardRange {
  if (period !== 'custom') return { period }
  return { period, from: undefined, to: undefined }
}
/** Summary card (compact, not oversized — PRD 8.1). */
function SummaryCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string
  value: string
  icon: React.ReactNode
  tone: 'neutral' | 'success' | 'warning' | 'info'
}) {
  const toneClasses = {
    neutral: 'bg-neutral-100 text-neutral-600',
    success: 'bg-success-100 text-success-700',
    warning: 'bg-warning-100 text-warning-700',
    info: 'bg-info-100 text-info-700',
  } as const
  return (
    <div className="flex items-center gap-3 rounded-lg border border-neutral-200 bg-white p-4">
      <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${toneClasses[tone]}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs text-neutral-500">{label}</p>
        <p className="truncate text-lg font-bold text-neutral-900">{value}</p>
      </div>
    </div>
  )
}

function SectionCard({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-lg border border-neutral-200 bg-white">
      <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-900">
        {title}
      </h2>
      {children}
    </section>
  )
}

export function DashboardPage() {
  const [period, setPeriod] = useState<DashboardPeriod>('today')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const customReady = period !== 'custom' || (from !== '' && to !== '' && from <= to)

  const range = useMemo<DashboardRange>(
    () => (period === 'custom' ? { period, from, to } : periodRange(period)),
    [period, from, to],
  )

  const effectiveRange: DashboardRange = customReady ? range : { period: 'today' }

  const summaryQuery = useDashboardSummary(effectiveRange)
  const recentQuery = useDashboardRecentTransactions(effectiveRange)
  const lowStockQuery = useDashboardLowStock()
  const summary = summaryQuery.data
  const retry = () => {
    void summaryQuery.refetch()
    void recentQuery.refetch()
    void lowStockQuery.refetch()
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-neutral-900">Dashboard</h1>
        {env.useMock ? (
          <Badge variant="warning">Data demo — backend belum terhubung</Badge>
        ) : null}
      </div>

      {/* Period filters */}
      <div className="flex flex-wrap items-end gap-2">
        <SlidersHorizontal aria-hidden="true" className="mb-2 h-4 w-4 text-neutral-400" />
        {(['today', 'last7', 'last30', 'custom'] as const).map((p) => (
          <Button
            key={p}
            size="sm"
            variant={period === p ? 'primary' : 'secondary'}
            onClick={() => setPeriod(p)}
          >
            {PERIOD_LABELS[p]}
          </Button>
        ))}
        {period === 'custom' ? (
          <div className="flex flex-wrap items-end gap-2">
            <Input
              label="Dari"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-40"
            />
            <Input
              label="Sampai"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-40"
            />
          </div>
        ) : null}
      </div>

      {period === 'custom' && !customReady ? (
        <p role="alert" className="rounded-md bg-warning-50 px-3 py-2 text-sm text-warning-800">
          Pilih tanggal mulai dan akhir yang valid (tanggal mulai tidak boleh melewati tanggal akhir).
        </p>
      ) : null}

      {summaryQuery.isPending || recentQuery.isPending ? (
        <div className="flex items-center justify-center py-16">
          <LoadingIndicator label="Memuat data dashboard" />
        </div>
      ) : summaryQuery.isError || recentQuery.isError ? (
        <ErrorState
          title="Gagal memuat dashboard"
          message={
            summaryQuery.error instanceof Error
              ? summaryQuery.error.message
              : 'Gagal memuat data. Silakan coba lagi.'
          }
          onRetry={retry}
          retrying={summaryQuery.isRefetching}
        />
      ) : !summary ? (
        <EmptyState
          title="Data dashboard belum tersedia"
          description="Belum ada data untuk rentang waktu yang dipilih."
        />
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <SummaryCard
              label="Total Produk"
              value={formatNumberId(summary.totalProducts)}
              icon={<Package className="h-5 w-5" />}
              tone="neutral"
            />
            <SummaryCard
              label="Total Stok Tersedia"
              value={formatNumberId(summary.totalAvailableStock)}
              icon={<ClipboardCheck className="h-5 w-5" />}
              tone="info"
            />
            <SummaryCard
              label={`Pembelian (${PERIOD_LABELS[effectiveRange.period]})`}
              value={formatNumberId(summary.purchasesCount)}
              icon={<ShoppingCart className="h-5 w-5" />}
              tone="info"
            />
            <SummaryCard
              label={`Penjualan (${PERIOD_LABELS[effectiveRange.period]})`}
              value={formatNumberId(summary.salesCount)}
              icon={<ArrowUpRight className="h-5 w-5" />}
              tone="success"
            />
            <SummaryCard
              label="Produk Stok Rendah"
              value={formatNumberId(summary.lowStockCount)}
              icon={<AlertTriangle className="h-5 w-5" />}
              tone="warning"
            />
          </div>

          {/* Summaries: sales, purchase, movements */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <SummaryCard
              label="Total Penjualan (Rp)"
              value={formatRupiah(summary.salesTotalAmount)}
              icon={<ArrowUpRight className="h-5 w-5" />}
              tone="success"
            />
            <SummaryCard
              label="Total Pembelian (Rp)"
              value={formatRupiah(summary.purchasesTotalAmount)}
              icon={<ShoppingCart className="h-5 w-5" />}
              tone="info"
            />
            <SummaryCard
              label="Penyesuaian Stok (satuan dasar)"
              value={formatNumberId(summary.movementAdjustment)}
              icon={<ArrowDownRight className="h-5 w-5" />}
              tone="neutral"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <SummaryCard
              label="Barang Masuk (satuan dasar)"
              value={formatNumberId(summary.movementIn)}
              icon={<ArrowUpRight className="h-5 w-5" />}
              tone="success"
            />
            <SummaryCard
              label="Barang Keluar (satuan dasar)"
              value={formatNumberId(summary.movementOut)}
              icon={<ArrowDownRight className="h-5 w-5" />}
              tone="warning"
            />
          </div>

          {/* Recent transactions */}
          <SectionCard title="Transaksi Terbaru">
            {recentQuery.isError ? (
              <div className="p-4">
                <ErrorState onRetry={retry} />
              </div>
            ) : recentQuery.data && recentQuery.data.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                    <tr>
                      <th scope="col" className="px-4 py-2.5">No. Referensi</th>
                      <th scope="col" className="px-4 py-2.5">Tanggal</th>
                      <th scope="col" className="px-4 py-2.5">Jenis</th>
                      <th scope="col" className="px-4 py-2.5">Pihak</th>
                      <th scope="col" className="px-4 py-2.5 text-right">Total</th>
                      <th scope="col" className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {recentQuery.data.map((trx) => (
                      <tr key={trx.id} className="hover:bg-neutral-50">
                        <td className="px-4 py-2.5 font-medium text-neutral-900">{trx.referenceNumber}</td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-neutral-600">
                          {formatDateTimeId(trx.date)}
                        </td>
                        <td className="px-4 py-2.5">
                          {trx.type === 'purchase' ? 'Pembelian' : trx.type === 'sales' ? 'Penjualan' : 'Penyesuaian'}
                        </td>
                        <td className="px-4 py-2.5 text-neutral-600">{trx.party}</td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-medium text-neutral-900">
                          {trx.totalAmount > 0 ? formatRupiah(trx.totalAmount) : '—'}
                        </td>
                        <td className="px-4 py-2.5">
                          <Badge
                            variant={
                              trx.status === 'COMPLETED' || trx.status === 'RECEIVED' || trx.status === 'APPROVED'
                                ? 'success'
                                : 'warning'
                            }
                          >
                            {trx.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4">
                <EmptyState title="Belum ada transaksi pada rentang ini" />
              </div>
            )}
          </SectionCard>

          {/* Low stock list */}
          <SectionCard title="Produk Stok Rendah">
            {lowStockQuery.isPending ? (
              <div className="flex justify-center p-6">
                <LoadingIndicator />
              </div>
            ) : lowStockQuery.isError ? (
              <div className="p-4">
                <ErrorState onRetry={retry} />
              </div>
            ) : lowStockQuery.data && lowStockQuery.data.length > 0 ? (
              <ul className="divide-y divide-neutral-100">
                {lowStockQuery.data.map((p) => (
                  <li
                    key={p.productId}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-neutral-900">{p.name}</p>
                      <p className="text-xs text-neutral-500">{p.sku}</p>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className="text-neutral-500">
                        Stok: {formatNumberId(p.availableStock)} {p.baseUnit}
                      </span>
                      <span className="text-neutral-400">/ min: {formatNumberId(p.minimumStock)}</span>
                      <Badge variant="warning">Stok Rendah</Badge>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-4">
                <EmptyState title="Tidak ada produk dengan stok rendah" />
              </div>
            )}
          </SectionCard>
        </>
      )}
    </div>
  )
}
