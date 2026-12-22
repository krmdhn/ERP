/** Stok Barang (PRD 6.5): daftar stok satuan dasar, filter, link kartu stok. */

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DataTable, PageHeader, Pagination } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Badge, Input, Select } from '@/components/ui'
import { formatNumberId } from '@/lib'
import { useCategories } from '@/hooks/useMaster'
import { useStockRows } from '@/hooks/useInventory'
import type { StockRow } from '@/types'

export function StockPage() {
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState<number | ''>('')
  const [status, setStatus] = useState<'normal' | 'low' | ''>('')
  const [page, setPage] = useState(1)

  const query = useStockRows({
    search,
    categoryId: categoryId || undefined,
    status: status || undefined,
    page,
    pageSize: 10,
  })
  const categoriesQuery = useCategories({ pageSize: 50 })

  const columns = useMemo<Array<DataTableColumn<StockRow>>>(
    () => [
      { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono text-xs">{r.sku}</span> },
      { key: 'name', header: 'Produk', render: (r) => <span className="font-medium text-neutral-900">{r.name}</span> },
      { key: 'category', header: 'Kategori', render: (r) => r.categoryName, hideOnMobile: true },
      { key: 'stock', header: 'Stok Tersedia', align: 'right', render: (r) => `${formatNumberId(r.availableStock)} ${r.baseUnit}` },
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
      {
        key: 'actions',
        header: 'Aksi',
        align: 'right',
        render: (r) => (
          <Link
            to={`/inventory/stock?tab=movements&productId=${r.productId}`}
            className="text-sm font-medium text-primary-600 hover:text-primary-700"
          >
            Kartu Stok
          </Link>
        ),
      },
    ],
    [],
  )

  return (
    <div>
      <PageHeader
        title="Stok Barang"
        description="Saldo stok terkini dalam satuan dasar. Stok hanya berubah melalui transaksi backend."
      />

      <div className="mb-3 flex flex-wrap gap-3">
        <div className="w-full max-w-xs">
          <Input
            label="Cari"
            placeholder="Nama produk atau SKU"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <div className="w-48">
          <Select
            label="Kategori"
            value={categoryId === '' ? '' : String(categoryId)}
            onChange={(e) => {
              setCategoryId(e.target.value === '' ? '' : Number(e.target.value))
              setPage(1)
            }}
            options={[
              { value: '', label: 'Semua' },
              ...(categoriesQuery.data?.items ?? []).map((c) => ({ value: String(c.id), label: c.name })),
            ]}
          />
        </div>
        <div className="w-44">
          <Select
            label="Status Stok"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value === '' ? '' : (e.target.value as 'normal' | 'low'))
              setPage(1)
            }}
            options={[
              { value: '', label: 'Semua' },
              { value: 'normal', label: 'Normal' },
              { value: 'low', label: 'Stok Rendah' },
            ]}
          />
        </div>
      </div>

      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable
          columns={columns}
          rows={query.data?.items}
          getRowKey={(r) => r.productId}
          loading={query.isPending}
          error={query.isError ? query.error : undefined}
          onRetry={() => void query.refetch()}
          emptyTitle="Belum ada data stok"
          emptyDescription="Stok akan muncul setelah produk dan transaksi tersedia."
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
