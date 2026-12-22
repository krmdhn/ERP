/**
 * Dashboard ringkas: total produk, produk stok menipis, penjualan hari ini,
 * daftar transaksi penjualan terbaru, dan (super_admin) laba + nilai persediaan.
 */

import {
  AlertTriangle,
  DollarSign,
  Package,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react'
import {
  Badge,
  EmptyState,
  ErrorState,
  LoadingIndicator,
} from '@/components/ui'
import { formatDateTimeId, formatNumberId, formatRupiah } from '@/lib'
import { env } from '@/config'
import { useAuth } from '@/features'
import {
  useDashboardLowStock,
  useDashboardRecentTransactions,
  useDashboardSummary,
} from '@/hooks/useDashboard'

function SummaryCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string
  value: string
  icon: React.ReactNode
  tone: 'neutral' | 'success' | 'warning'
}) {
  const toneClasses = {
    neutral: 'bg-neutral-100 text-neutral-600',
    success: 'bg-success-100 text-success-700',
    warning: 'bg-warning-100 text-warning-700',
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

export function DashboardPage() {
  const today = { period: 'today' } as const
  const { hasPermission } = useAuth()
  const canFinance = hasPermission('finance.view')

  const summaryQuery = useDashboardSummary(today)
  const recentQuery   = useDashboardRecentTransactions(today)
  const lowStockQuery = useDashboardLowStock()

  const summary = summaryQuery.data
  const recentSales = (recentQuery.data ?? []).filter((trx) => trx.type === 'sales')

  const retry = () => {
    void summaryQuery.refetch()
    void recentQuery.refetch()
    void lowStockQuery.refetch()
  }

  if (summaryQuery.isPending || recentQuery.isPending) {
    return (
      <div className="flex items-center justify-center py-16">
        <LoadingIndicator label="Memuat data dashboard" />
      </div>
    )
  }

  if (summaryQuery.isError || recentQuery.isError) {
    return (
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
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-neutral-900">Dashboard</h1>
        {env.useMock ? (
          <Badge variant="warning">Data demo — backend belum terhubung</Badge>
        ) : null}
      </div>

      {/* Ringkasan hari ini */}
      {summary ? (
        <div className={`grid grid-cols-1 gap-3 ${canFinance ? 'sm:grid-cols-5' : 'sm:grid-cols-3'}`}>
          <SummaryCard
            label="Total Produk"
            value={formatNumberId(summary.totalProducts)}
            icon={<Package className="h-5 w-5" />}
            tone="neutral"
          />
          <SummaryCard
            label="Produk Stok Menipis"
            value={formatNumberId(summary.lowStockCount)}
            icon={<AlertTriangle className="h-5 w-5" />}
            tone="warning"
          />
          <SummaryCard
            label="Penjualan Hari Ini"
            value={`${formatNumberId(summary.salesCount)} — ${formatRupiah(summary.salesTotalAmount)}`}
            icon={<ShoppingCart className="h-5 w-5" />}
            tone="success"
          />
          {canFinance ? (
            <SummaryCard
              label="Laba Hari Ini"
              value={formatRupiah(summary.todayProfit ?? 0)}
              icon={<TrendingUp className="h-5 w-5" />}
              tone="success"
            />
          ) : null}
          {canFinance ? (
            <SummaryCard
              label="Nilai Persediaan"
              value={formatRupiah(summary.totalInventoryValue ?? 0)}
              icon={<DollarSign className="h-5 w-5" />}
              tone="neutral"
            />
          ) : null}
        </div>
      ) : (
        <EmptyState title="Data dashboard belum tersedia" />
      )}

      {/* Transaksi penjualan terbaru */}
      <section className="rounded-lg border border-neutral-200 bg-white">
        <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-900">
          Transaksi Penjualan Terbaru
        </h2>
        {recentQuery.isError ? (
          <div className="p-4">
            <ErrorState onRetry={retry} />
          </div>
        ) : recentSales.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                <tr>
                  <th scope="col" className="px-4 py-2.5">No. Penjualan</th>
                  <th scope="col" className="px-4 py-2.5">Tanggal</th>
                  <th scope="col" className="px-4 py-2.5">Pelanggan</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Total</th>
                  <th scope="col" className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {recentSales.map((trx) => (
                  <tr key={trx.id} className="hover:bg-neutral-50">
                    <td className="px-4 py-2.5 font-medium text-neutral-900">{trx.referenceNumber}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-neutral-600">
                      {formatDateTimeId(trx.date)}
                    </td>
                    <td className="px-4 py-2.5 text-neutral-600">{trx.party}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right font-medium text-neutral-900">
                      {trx.totalAmount > 0 ? formatRupiah(trx.totalAmount) : '—'}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant={trx.status === 'COMPLETED' ? 'success' : 'warning'}>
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
            <EmptyState title="Belum ada transaksi penjualan hari ini" />
          </div>
        )}
      </section>
    </div>
  )
}
