import {
  AlertTriangle,
  ArrowRightLeft,
  DollarSign,
  Package,
  ShoppingBag,
  ShoppingCart,
  Store,
  TrendingUp,
  Warehouse,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, EmptyState, ErrorState, LoadingIndicator } from '@/components/ui'
import { formatDateTimeId, formatNumberId, formatRupiah } from '@/lib'
import { env } from '@/config'
import { useAuth } from '@/features'
import {
  useDashboardLowStock,
  useDashboardMarketStock,
  useDashboardRecentTransactions,
  useDashboardSummary,
} from '@/hooks/useDashboard'
import type { DashboardLocation, GudangSummary, PasarSummary } from '@/types/dashboard'

interface Props {
  location?: DashboardLocation
}

function SummaryCard({
  label, value, icon, tone,
}: {
  label: string
  value: string
  icon: React.ReactNode
  tone: 'neutral' | 'success' | 'warning'
}) {
  const tones = {
    neutral: 'bg-neutral-100 text-neutral-600',
    success: 'bg-success-100 text-success-700',
    warning: 'bg-warning-100 text-warning-700',
  } as const
  return (
    <div className="ui-card flex items-center gap-3 rounded-lg border border-neutral-200 bg-white p-4">
      <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${tones[tone]}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs text-neutral-500">{label}</p>
        <p className="truncate text-lg font-bold text-neutral-900">{value}</p>
      </div>
    </div>
  )
}

export function DashboardPage({ location = 'gudang' }: Props) {
  const { hasPermission } = useAuth()
  const canFinance   = hasPermission('finance.view')
  const canTransfer  = hasPermission('inventory.adjust.approve')
  const canSell      = hasPermission('sales.manage')

  const range = { period: 'today' as const, location }

  const summaryQuery = useDashboardSummary(range)
  const recentQuery  = useDashboardRecentTransactions(range)
  const lowStockQuery    = useDashboardLowStock(location === 'gudang')
  const marketStockQuery = useDashboardMarketStock(location === 'pasar')

  const summary = summaryQuery.data
  const recentSales = (recentQuery.data ?? []).filter((t) => t.type === 'sales')

  const retry = () => {
    void summaryQuery.refetch()
    void recentQuery.refetch()
    if (location === 'gudang') void lowStockQuery.refetch()
    else void marketStockQuery.refetch()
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

  const title  = location === 'pasar' ? 'Dashboard Pasar' : 'Dashboard Gudang'
  const isGudang = location === 'gudang'

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-neutral-900">
          {isGudang ? <Warehouse className="inline mr-2 h-5 w-5 text-neutral-500" /> : <Store className="inline mr-2 h-5 w-5 text-neutral-500" />}
          {title}
        </h1>
        <div className="flex items-center gap-2">
          {env.useMock && <Badge variant="warning">Data demo</Badge>}
          {/* CTA per lokasi, sesuai permission */}
          {isGudang && canTransfer && (
            <Link
              to="/inventory/market"
              className="inline-flex items-center gap-1.5 h-8 px-3 text-sm font-medium rounded-md border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 transition-colors"
            >
              <ArrowRightLeft className="h-4 w-4" />
              Pindah ke Pasar
            </Link>
          )}
          {!isGudang && canSell && (
            <Link
              to="/pasar/penjualan/baru"
              className="inline-flex items-center gap-1.5 h-8 px-3 text-sm font-medium rounded-md bg-primary-600 text-white hover:bg-primary-700 shadow-xs transition-colors"
            >
              <ShoppingCart className="h-4 w-4" />
              Jual di Pasar
            </Link>
          )}
        </div>
      </div>

      {/* Kartu ringkasan */}
      {summary ? (
        isGudang
          ? <GudangCards summary={summary as GudangSummary} canFinance={canFinance} />
          : <PasarCards  summary={summary as PasarSummary}  canFinance={canFinance} />
      ) : (
        <EmptyState title="Data dashboard belum tersedia" />
      )}

      {/* Tabel transaksi penjualan terbaru */}
      <section className="rounded-lg border border-neutral-200 bg-white">
        <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-900">
          {isGudang ? 'Penjualan Gudang Terbaru' : 'Penjualan Pasar Terbaru'}
        </h2>
        {recentQuery.isError ? (
          <div className="p-4"><ErrorState onRetry={retry} /></div>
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
                    <td className="whitespace-nowrap px-4 py-2.5 text-neutral-600">{formatDateTimeId(trx.date)}</td>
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
            <EmptyState title={isGudang ? 'Belum ada penjualan gudang hari ini' : 'Belum ada penjualan pasar hari ini'} />
          </div>
        )}
      </section>

      {/* Pasar: tabel stok pasar */}
      {!isGudang && (
        <section className="rounded-lg border border-neutral-200 bg-white">
          <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-900">
            Stok di Pasar
          </h2>
          {marketStockQuery.isPending ? (
            <div className="p-4"><LoadingIndicator label="Memuat stok pasar" /></div>
          ) : marketStockQuery.isError ? (
            <div className="p-4"><ErrorState onRetry={() => void marketStockQuery.refetch()} /></div>
          ) : (marketStockQuery.data ?? []).length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
                  <tr>
                    <th scope="col" className="px-4 py-2.5">SKU</th>
                    <th scope="col" className="px-4 py-2.5">Produk</th>
                    <th scope="col" className="px-4 py-2.5">Kategori</th>
                    <th scope="col" className="px-4 py-2.5 text-right">Stok Pasar</th>
                    <th scope="col" className="px-4 py-2.5">Satuan</th>
                    {canFinance && <th scope="col" className="px-4 py-2.5 text-right">Modal/pcs</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {(marketStockQuery.data ?? []).map((row) => (
                    <tr key={row.productId} className="hover:bg-neutral-50">
                      <td className="px-4 py-2.5 font-mono text-xs text-neutral-500">{row.sku}</td>
                      <td className="px-4 py-2.5 font-medium text-neutral-900">{row.name}</td>
                      <td className="px-4 py-2.5 text-neutral-600">{row.categoryName}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-neutral-900">
                        {formatNumberId(row.marketStock)}
                      </td>
                      <td className="px-4 py-2.5 text-neutral-600">{row.baseUnit}</td>
                      {canFinance && (
                        <td className="px-4 py-2.5 text-right text-neutral-700">
                          {row.marketAvgCost != null ? formatRupiah(row.marketAvgCost) : '—'}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4">
              <EmptyState title="Tidak ada stok di pasar saat ini" />
            </div>
          )}
        </section>
      )}
    </div>
  )
}

// ── Sub-komponen kartu per lokasi ─────────────────────────────────────────────

function GudangCards({ summary, canFinance }: { summary: GudangSummary; canFinance: boolean }) {
  const cols = canFinance ? 'sm:grid-cols-3 lg:grid-cols-6' : 'sm:grid-cols-4'
  return (
    <div className={`grid grid-cols-1 gap-3 ${cols}`}>
      <SummaryCard label="Total Produk"       value={formatNumberId(summary.totalProducts)}         icon={<Package className="h-5 w-5" />}         tone="neutral" />
      <SummaryCard label="Stok Menipis"       value={formatNumberId(summary.lowStockCount)}         icon={<AlertTriangle className="h-5 w-5" />}    tone="warning" />
      <SummaryCard label="Dipindah ke Pasar"  value={`${formatNumberId(summary.transferToMarketToday)} pcs`} icon={<ArrowRightLeft className="h-5 w-5" />}  tone="neutral" />
      <SummaryCard label="Penjualan Gudang"   value={`${formatNumberId(summary.salesCount)} — ${formatRupiah(summary.salesTotalAmount)}`} icon={<ShoppingCart className="h-5 w-5" />}  tone="success" />
      {canFinance && (
        <SummaryCard label="Laba Kotor"       value={formatRupiah(summary.todayProfit ?? 0)}        icon={<TrendingUp className="h-5 w-5" />}       tone="success" />
      )}
      {canFinance && (
        <SummaryCard label="Nilai Persediaan" value={formatRupiah(summary.totalInventoryValue ?? 0)} icon={<DollarSign className="h-5 w-5" />}      tone="neutral" />
      )}
    </div>
  )
}

function PasarCards({ summary, canFinance }: { summary: PasarSummary; canFinance: boolean }) {
  const cols = canFinance ? 'sm:grid-cols-4' : 'sm:grid-cols-2'
  return (
    <div className={`grid grid-cols-1 gap-3 ${cols}`}>
      <SummaryCard label="Total Stok di Pasar" value={`${formatNumberId(summary.totalMarketStock)} pcs`} icon={<ShoppingBag className="h-5 w-5" />} tone="neutral" />
      <SummaryCard label="Penjualan Pasar"      value={`${formatNumberId(summary.salesCount)} — ${formatRupiah(summary.salesTotalAmount)}`} icon={<ShoppingCart className="h-5 w-5" />} tone="success" />
      {canFinance && (
        <SummaryCard label="Laba Kotor Pasar"   value={formatRupiah(summary.todayProfit ?? 0)}         icon={<TrendingUp className="h-5 w-5" />}  tone="success" />
      )}
      {canFinance && (
        <SummaryCard label="Nilai Stok Pasar"   value={formatRupiah(summary.totalMarketValue ?? 0)}    icon={<DollarSign className="h-5 w-5" />}  tone="neutral" />
      )}
    </div>
  )
}
