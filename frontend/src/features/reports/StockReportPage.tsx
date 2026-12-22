/** Laporan Stok (PRD 6.11) — kolom modal/nilai persediaan hanya untuk finance.view. */

import { useState } from 'react'
import { DataTable, PageHeader } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Badge } from '@/components/ui'
import { formatNumberId, formatRupiah } from '@/lib'
import { useAuth } from '@/features'
import { useStockReport } from '@/hooks/useReports'
import { ReportToolbar } from './ReportToolbar'
import type { ReportFilter, StockRow } from '@/types'

export function StockReportPage({ location }: { location?: 'pasar' }) {
  const isPasar = location === 'pasar'
  const [filter, setFilter] = useState<ReportFilter>(
    isPasar ? { location: 'pasar' } : {}
  )
  const query = useStockReport(filter)
  const { hasPermission } = useAuth()
  const canFinance = hasPermission('finance.view')

  const rows = query.data?.rows

  const columns: Array<DataTableColumn<StockRow>> = [
    { key: 'sku',  header: 'SKU',     render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
    { key: 'name', header: 'Produk',  render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'category', header: 'Kategori', render: (r) => r.categoryName },
    ...(!isPasar ? [
      { key: 'stock' as const,  header: 'Stok Gudang', align: 'right' as const, render: (r: StockRow) => `${formatNumberId(r.availableStock ?? 0)} ${r.baseUnit}` },
    ] : []),
    { key: 'market', header: isPasar ? 'Stok Pasar' : 'Stok Pasar', align: 'right', render: (r) => `${formatNumberId(r.marketStock ?? 0)} ${r.baseUnit}`, hideOnMobile: !isPasar },
    { key: 'min', header: 'Min. Stok', align: 'right', render: (r) => formatNumberId(r.minimumStock), hideOnMobile: true },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.status === 'low' ? 'warning' : 'success'}>
          {r.status === 'low' ? 'Stok Rendah' : 'Normal'}
        </Badge>
      ),
    },
    ...(canFinance && !isPasar
      ? ([
          { key: 'avgCost',       header: 'Modal/pcs',        align: 'right' as const, render: (r: StockRow) => r.avgCost       !== undefined ? formatRupiah(r.avgCost)       : '—' },
          { key: 'inventoryValue', header: 'Nilai Persediaan', align: 'right' as const, render: (r: StockRow) => r.inventoryValue !== undefined ? formatRupiah(r.inventoryValue) : '—' },
        ] satisfies Array<DataTableColumn<StockRow>>)
      : []),
  ]

  return (
    <div>
      <PageHeader
        title={isPasar ? 'Laporan Stok Pasar' : 'Laporan Stok'}
        description={isPasar ? 'Posisi stok produk di pasar.' : 'Posisi stok terkini per produk dalam satuan dasar.'}
      />
      <ReportToolbar
        report="stock"
        filter={filter}
        onChange={(patch) => setFilter({ ...filter, ...patch })}
        {...(isPasar ? { hideTabs: true, hideProductCategory: true } : {})}
      />
      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable
          columns={columns}
          rows={rows}
          getRowKey={(r) => r.productId}
          loading={query.isPending}
          error={query.isError ? query.error : undefined}
          onRetry={() => void query.refetch()}
          emptyTitle="Tidak ada data untuk filter ini"
        />
      </div>
      {canFinance && !isPasar && query.data && query.data.rows.length > 0 ? (
        <p className="mt-3 text-right text-sm font-semibold text-neutral-900">
          Total Nilai Persediaan: {formatRupiah(query.data.totalInventoryValue ?? 0)}
        </p>
      ) : null}
    </div>
  )
}
