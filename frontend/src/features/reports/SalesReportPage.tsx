/** Laporan Penjualan (PRD 6.11). */

import { useState } from 'react'
import { DataTable, PageHeader } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { formatDateId, formatNumberId, formatRupiah } from '@/lib'
import { useCustomers } from '@/hooks/useMaster'
import { useSalesReport } from '@/hooks/useReports'
import { ReportToolbar } from './ReportToolbar'
import type { ReportFilter, SalesReportRow } from '@/types'

export function SalesReportPage() {
  const [filter, setFilter] = useState<ReportFilter>({})
  const [customerId, setCustomerId] = useState('')
  const query = useSalesReport({
    ...filter,
    customerId: customerId ? Number(customerId) : undefined,
  })
  const customersQuery = useCustomers({ pageSize: 50 })

  const columns: Array<DataTableColumn<SalesReportRow>> = [
    { key: 'date', header: 'Tanggal', render: (r) => formatDateId(r.date) },
    { key: 'no', header: 'No. Penjualan', render: (r) => <span className="font-mono text-xs">{r.salesNumber}</span> },
    { key: 'customer', header: 'Pelanggan', render: (r) => r.customerName },
    { key: 'product', header: 'Produk', render: (r) => r.productName },
    { key: 'qty', header: 'Jumlah', align: 'right', render: (r) => `${formatNumberId(r.quantity)} ${r.unit}` },
    { key: 'price', header: 'Harga Jual', align: 'right', render: (r) => formatRupiah(r.sellingPrice), hideOnMobile: true },
    { key: 'subtotal', header: 'Subtotal', align: 'right', render: (r) => <span className="font-medium">{formatRupiah(r.subtotal)}</span> },
  ]

  const total = (query.data ?? []).reduce((sum, r) => sum + r.subtotal, 0)

  return (
    <div>
      <PageHeader title="Laporan Penjualan" description="Rincian item penjualan yang telah diposting." />
      <ReportToolbar
        report="sales"
        filter={filter}
        onChange={(patch) => setFilter({ ...filter, ...patch })}
        partyLabel="Pelanggan"
        partyValue={customerId}
        onPartyChange={setCustomerId}
        partyOptions={(customersQuery.data?.items ?? []).map((c) => ({
          value: String(c.id),
          label: c.name,
        }))}
      />
      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable
          columns={columns}
          rows={query.data}
          getRowKey={(r) => `${r.salesNumber}-${r.productName}`}
          loading={query.isPending}
          error={query.isError ? query.error : undefined}
          onRetry={() => void query.refetch()}
          emptyTitle="Tidak ada penjualan untuk filter ini"
        />
      </div>
      {query.data && query.data.length > 0 ? (
        <p className="mt-3 text-right text-sm font-semibold text-neutral-900">
          Total: {formatRupiah(total)}
        </p>
      ) : null}
    </div>
  )
}
