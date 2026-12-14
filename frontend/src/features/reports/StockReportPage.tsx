/** Laporan Stok (PRD 6.11). */

import { useState } from 'react'
import { DataTable, PageHeader } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Badge } from '@/components/ui'
import { formatNumberId } from '@/lib'
import { useStockReport } from '@/hooks/useReports'
import { ReportToolbar } from './ReportToolbar'
import type { ReportFilter, StockRow } from '@/types'

export function StockReportPage() {
  const [filter, setFilter] = useState<ReportFilter>({})
  const query = useStockReport(filter)

  const columns: Array<DataTableColumn<StockRow>> = [
    { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
    { key: 'name', header: 'Produk', render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'category', header: 'Kategori', render: (r) => r.categoryName },
    { key: 'stock', header: 'Stok', align: 'right', render: (r) => `${formatNumberId(r.availableStock)} ${r.baseUnit}` },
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
  ]

  return (
    <div>
      <PageHeader title="Laporan Stok" description="Posisi stok terkini per produk dalam satuan dasar." />
      <ReportToolbar
        report="stock"
        filter={filter}
        onChange={(patch) => setFilter({ ...filter, ...patch })}
      />
      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable
          columns={columns}
          rows={query.data}
          getRowKey={(r) => r.productId}
          loading={query.isPending}
          error={query.isError ? query.error : undefined}
          onRetry={() => void query.refetch()}
          emptyTitle="Tidak ada data untuk filter ini"
        />
      </div>
    </div>
  )
}
