/** Laporan Pembelian (PRD 6.11). */

import { useState } from 'react'
import { DataTable, PageHeader } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { formatDateId, formatNumberId, formatRupiah } from '@/lib'
import { useSuppliers } from '@/hooks/useMaster'
import { usePurchaseReport } from '@/hooks/useReports'
import { ReportToolbar } from './ReportToolbar'
import type { PurchaseReportRow, ReportFilter } from '@/types'

export function PurchaseReportPage() {
  const [filter, setFilter] = useState<ReportFilter>({})
  const [supplierId, setSupplierId] = useState('')
  const query = usePurchaseReport({
    ...filter,
    supplierId: supplierId ? Number(supplierId) : undefined,
  })
  const suppliersQuery = useSuppliers({ pageSize: 50 })

  const columns: Array<DataTableColumn<PurchaseReportRow>> = [
    { key: 'date', header: 'Tanggal', render: (r) => formatDateId(r.date) },
    { key: 'no', header: 'No. Pembelian', render: (r) => <span className="font-mono text-xs">{r.purchaseNumber}</span> },
    { key: 'supplier', header: 'Supplier', render: (r) => r.supplierName },
    { key: 'product', header: 'Produk', render: (r) => r.productName },
    { key: 'qty', header: 'Jumlah', align: 'right', render: (r) => `${formatNumberId(r.quantity)} ${r.unit}` },
    { key: 'price', header: 'Harga Beli', align: 'right', render: (r) => formatRupiah(r.purchasePrice), hideOnMobile: true },
    { key: 'subtotal', header: 'Subtotal', align: 'right', render: (r) => <span className="font-medium">{formatRupiah(r.subtotal)}</span> },
  ]

  const total = (query.data ?? []).reduce((sum, r) => sum + r.subtotal, 0)

  return (
    <div>
      <PageHeader title="Laporan Pembelian" description="Rincian item pembelian yang telah diproses." />
      <ReportToolbar
        report="purchases"
        filter={filter}
        onChange={(patch) => setFilter({ ...filter, ...patch })}
        partyLabel="Supplier"
        partyValue={supplierId}
        onPartyChange={setSupplierId}
        partyOptions={(suppliersQuery.data?.items ?? []).map((s) => ({
          value: String(s.id),
          label: s.name,
        }))}
      />
      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable
          columns={columns}
          rows={query.data}
          getRowKey={(r) => `${r.purchaseNumber}-${r.productName}`}
          loading={query.isPending}
          error={query.isError ? query.error : undefined}
          onRetry={() => void query.refetch()}
          emptyTitle="Tidak ada pembelian untuk filter ini"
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
