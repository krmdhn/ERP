/** Daftar Penjualan (PRD 6.9). */

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DataTable, PageHeader, Pagination } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Badge, Button, Input, Select } from '@/components/ui'
import { formatDateId, formatNumberId, formatRupiah } from '@/lib'
import { useAuth } from '@/features'
import { useSales } from '@/hooks/useTransactions'
import type { SalesListRow, SalesStatus } from '@/types'

const STATUS_VARIANT: Record<SalesStatus, 'success' | 'neutral' | 'destructive'> = {
  DRAFT: 'neutral',
  COMPLETED: 'success',
  CANCELLED: 'destructive',
}

export function SalesListPage({ location }: { location?: 'gudang' | 'pasar' }) {
  const { hasPermission } = useAuth()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<SalesStatus | ''>('')
  const [page, setPage] = useState(1)

  const isPasar  = location === 'pasar'
  const basePath = isPasar ? '/pasar/penjualan' : '/sales'

  const query = useSales({ search, page, pageSize: 10 }, status || undefined, location)
  const canManage = hasPermission('sales.manage')

  const columns = useMemo<Array<DataTableColumn<SalesListRow>>>(
    () => [
      { key: 'no', header: 'No. Penjualan', render: (r) => <span className="font-mono text-xs">{r.salesNumber}</span> },
      { key: 'date', header: 'Tanggal', render: (r) => formatDateId(r.date) },
      { key: 'customer', header: 'Pelanggan', render: (r) => r.customerName },
      ...(!isPasar ? [{
        key: 'location' as const, header: 'Lokasi', render: (r: SalesListRow) => (
          <Badge variant={r.location === 'pasar' ? 'warning' : 'neutral'}>
            {r.location === 'pasar' ? 'Pasar' : 'Gudang'}
          </Badge>
        ), hideOnMobile: true,
      }] : []),
      { key: 'items', header: 'Item', align: 'right', render: (r) => formatNumberId(r.totalItems), hideOnMobile: true },
      { key: 'total', header: 'Total', align: 'right', render: (r) => formatRupiah(r.totalAmount) },
      { key: 'by', header: 'Dibuat Oleh', render: (r) => r.createdBy, hideOnMobile: true },
      { key: 'status', header: 'Status', render: (r) => <Badge variant={STATUS_VARIANT[r.status]}>{r.status}</Badge> },
      {
        key: 'actions',
        header: 'Aksi',
        align: 'right',
        render: (r) => (
          <Link to={`${basePath}/${r.id}`} className="text-sm font-medium text-primary-600 hover:text-primary-700">
            Detail
          </Link>
        ),
      },
    ],
    [isPasar, basePath],
  )

  return (
    <div>
      <PageHeader
        title={isPasar ? 'Penjualan Pasar' : 'Daftar Penjualan'}
        description="Riwayat transaksi penjualan beserta status."
        actions={
          canManage ? (
            <Link to={`${basePath}/baru`}>
              <Button>{isPasar ? 'Tambah Penjualan Pasar' : 'Tambah Penjualan'}</Button>
            </Link>
          ) : null
        }
      />

      <div className="mb-3 flex flex-wrap gap-3">
        <div className="w-full max-w-xs">
          <Input
            label="Cari"
            placeholder="Nomor penjualan"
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
            onChange={(e) => setStatus(e.target.value === '' ? '' : (e.target.value as SalesStatus))}
            options={[
              { value: '', label: 'Semua' },
              { value: 'DRAFT', label: 'DRAFT' },
              { value: 'COMPLETED', label: 'COMPLETED' },
              { value: 'CANCELLED', label: 'CANCELLED' },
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
          emptyTitle="Belum ada transaksi penjualan"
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
