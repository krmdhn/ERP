/** Laporan Penjualan (PRD 6.11) — kolom modal/laba hanya untuk finance.view. */

import { useState } from 'react'
import { DataTable, PageHeader } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { formatDateId, formatNumberId, formatRupiah } from '@/lib'
import { useAuth } from '@/features'
import { useSalesReport } from '@/hooks/useReports'
import { ReportToolbar, periodRange } from './ReportToolbar'
import type { ReportFilter, SalesReportRow } from '@/types'

export function SalesReportPage() {
  const defaultRange = periodRange(1)
  const [filter, setFilter]           = useState<ReportFilter>(defaultRange)
  const [customerSearch, setCustomerSearch] = useState('')

  const query = useSalesReport({
    ...filter,
    customerName: customerSearch.trim() || undefined,
  })

  const { hasPermission } = useAuth()
  const canFinance = hasPermission('finance.view')
  const rows = query.data?.rows

  const columns: Array<DataTableColumn<SalesReportRow>> = [
    { key: 'date',     header: 'Tanggal',      render: (r) => formatDateId(r.date) },
    { key: 'no',       header: 'No. Penjualan', render: (r) => <span className="font-mono text-xs">{r.salesNumber}</span> },
    { key: 'customer', header: 'Pelanggan',     render: (r) => r.customerName },
    { key: 'product',  header: 'Produk',        render: (r) => r.productName },
    { key: 'qty',      header: 'Jumlah', align: 'right', render: (r) => `${formatNumberId(r.quantity)} ${r.unit}` },
    { key: 'price',    header: 'Harga Jual', align: 'right', render: (r) => formatRupiah(r.sellingPrice), hideOnMobile: true },
    { key: 'subtotal', header: 'Subtotal',   align: 'right', render: (r) => <span className="font-medium">{formatRupiah(r.subtotal)}</span> },
    ...(canFinance
      ? ([
          { key: 'cogs',   header: 'Modal', align: 'right' as const, render: (r: SalesReportRow) => r.cogs   !== undefined ? formatRupiah(r.cogs)   : '-' },
          { key: 'profit', header: 'Laba',  align: 'right' as const, render: (r: SalesReportRow) => r.profit !== undefined ? formatRupiah(r.profit) : '-' },
        ] satisfies Array<DataTableColumn<SalesReportRow>>)
      : []),
  ]

  const total = (rows ?? []).reduce((sum, r) => sum + r.subtotal, 0)

  return (
    <div>
      <PageHeader title="Laporan Penjualan" description="Rincian item penjualan yang telah diposting." />
      <ReportToolbar
        report="sales"
        filter={filter}
        onChange={(patch) => setFilter({ ...filter, ...patch })}
        partyLabel="Cari Pelanggan"
        partyValue={customerSearch}
        onPartyChange={setCustomerSearch}
        partyInputMode
        showPeriodButtons
      />
      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable
          columns={columns}
          rows={rows}
          getRowKey={(r) => `${r.salesNumber}-${r.productName}`}
          loading={query.isPending}
          error={query.isError ? query.error : undefined}
          onRetry={() => void query.refetch()}
          emptyTitle="Tidak ada penjualan untuk filter ini"
        />
      </div>
      {rows && rows.length > 0 ? (
        <div className="mt-3 flex flex-col gap-1 text-right text-sm font-semibold text-neutral-900">
          <p>Total: {formatRupiah(total)}</p>
          {canFinance ? <p>Total Laba: {formatRupiah(query.data?.totalProfit ?? 0)}</p> : null}
        </div>
      ) : null}
    </div>
  )
}
