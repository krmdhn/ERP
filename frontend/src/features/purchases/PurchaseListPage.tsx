/** Daftar Pembelian (PRD 6.8). */

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DataTable, PageHeader, Pagination } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Badge, Button, Input, Select } from '@/components/ui'
import { formatDateId, formatNumberId, formatRupiah } from '@/lib'
import { useAuth } from '@/features'
import { usePurchases } from '@/hooks/useTransactions'
import type { PurchaseListRow, PurchaseStatus } from '@/types'

const STATUS_VARIANT: Record<PurchaseStatus, 'success' | 'warning' | 'info' | 'neutral' | 'destructive'> = {
  DRAFT: 'neutral',
  WAITING_RECEIPT: 'warning',
  RECEIVED: 'info',
  COMPLETED: 'success',
  CANCELLED: 'destructive',
}

export function PurchaseListPage() {
  const { hasPermission } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<PurchaseStatus | ''>('')
  const [page, setPage] = useState(1)

  const query = usePurchases({ search, page, pageSize: 10 }, status || undefined)
  const canManage = hasPermission('purchases.manage')

  const columns = useMemo<Array<DataTableColumn<PurchaseListRow>>>(
    () => [
      { key: 'no', header: 'No. Pembelian', render: (r) => <span className="font-mono text-xs">{r.purchaseNumber}</span> },
      { key: 'date', header: 'Tanggal', render: (r) => formatDateId(r.date) },
      { key: 'supplier', header: 'Supplier', render: (r) => r.supplierName },
      { key: 'items', header: 'Item', align: 'right', render: (r) => formatNumberId(r.totalItems), hideOnMobile: true },
      { key: 'total', header: 'Total', align: 'right', render: (r) => formatRupiah(r.totalAmount) },
      { key: 'by', header: 'Dibuat Oleh', render: (r) => r.createdBy, hideOnMobile: true },
      { key: 'status', header: 'Status', render: (r) => <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge> },
      {
        key: 'actions',
        header: 'Aksi',
        align: 'right',
        render: (r) => (
          <Link to={`/purchases/${r.id}`} className="text-sm font-medium text-primary-600 hover:text-primary-700">
            Detail
          </Link>
        ),
      },
    ],
    [],
  )

  return (
    <div>
      <PageHeader
        title="Daftar Pembelian"
        description="Riwayat transaksi pembelian beserta status penerimaan barang."
        actions={
          canManage ? (
            <Link to="/purchases/new">
              <Button>Tambah Pembelian</Button>
            </Link>
          ) : null
        }
      />

      <div className="mb-3 flex flex-wrap gap-3">
        <div className="w-full max-w-xs">
          <Input
            label="Cari"
            placeholder="Nomor pembelian"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <div className="w-48">
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value === '' ? '' : (e.target.value as PurchaseStatus))}
            options={[
              { value: '', label: 'Semua' },
              ...(Object.keys(STATUS_VARIANT) as PurchaseStatus[]).map((s) => ({ value: s, label: s })),
            ]}
          />
        </div>
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable
          columns={columns}
          rows={query.data?.items}
          getRowKey={(r) => r.id}
          loading={query.isPending}
          error={query.isError ? query.error : undefined}
          onRetry={() => void query.refetch()}
          emptyTitle="Belum ada transaksi pembelian"
        />
      </div>

      {query.data ? (
        <Pagination
          page={query.data.page}
          pageSize={query.data.pageSize}
          total={query.data.total}
          onPageChange={setPage}
        />
      ) : null}
    </div>
  )
}
