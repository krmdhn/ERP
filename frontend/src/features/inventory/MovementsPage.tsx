/** Kartu Stok / Riwayat Mutasi (PRD 6.6). */

import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DataTable, PageHeader, Pagination } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Badge, Input, Select } from '@/components/ui'
import { formatDateTimeId, formatNumberId } from '@/lib'
import { useProducts } from '@/hooks/useMaster'
import { useMovementRows } from '@/hooks/useInventory'
import type { MovementRow, MovementType } from '@/types'

const TYPE_LABELS: Record<MovementType, string> = {
  IN:         'Masuk',
  OUT:        'Keluar',
  ADJUSTMENT: 'Penyesuaian',
  RETURN:     'Kembali dari Pasar',
}

function movementLabel(r: MovementRow): string {
  if (r.movementLabel) return r.movementLabel
  return TYPE_LABELS[r.movementType] ?? r.movementType
}

export function MovementsPage({ embedded = false }: { embedded?: boolean } = {}) {
  const [params, setParams] = useSearchParams()
  const productId = params.get('productId') ? Number(params.get('productId')) : ''
  const [search, setSearch] = useState('')
  const [type, setType] = useState<MovementType | ''>('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const query = useMovementRows({
    search,
    productId: productId === '' ? undefined : productId,
    movementType: type || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
    reference: search,
    page,
    pageSize: 10,
  })
  const productsQuery = useProducts({ pageSize: 100 })

  const columns = useMemo<Array<DataTableColumn<MovementRow>>>(
    () => [
      { key: 'at', header: 'Waktu', render: (r) => <span className="whitespace-nowrap">{formatDateTimeId(r.createdAt)}</span> },
      { key: 'ref', header: 'No. Referensi', render: (r) => <span className="font-mono text-xs">{r.referenceNumber}</span> },
      { key: 'product', header: 'Produk', render: (r) => r.productName },
      {
        key: 'type',
        header: 'Jenis',
        render: (r) => {
          const isMarket = r.referenceNumber?.startsWith('PSR-')
          const variant =
            isMarket && r.movementType === 'OUT'    ? 'info'        :
            isMarket && r.movementType === 'RETURN' ? 'warning'     :
            r.movementType === 'IN'                 ? 'success'     :
            r.movementType === 'OUT'                ? 'destructive' :
            r.movementType === 'RETURN'             ? 'success'     :
                                                      'neutral'
          return (
            <Badge variant={variant}>
              {movementLabel(r)}
            </Badge>
          )
        },
      },
      { key: 'qty', header: 'Jumlah', align: 'right', render: (r) => `${formatNumberId(r.quantity)} ${r.unit}` },
      { key: 'base', header: 'Setara Dasar', align: 'right', render: (r) => formatNumberId(r.quantityBase), hideOnMobile: true },
      { key: 'user', header: 'Pengguna', render: (r) => r.createdBy, hideOnMobile: true },
      { key: 'desc', header: 'Keterangan', render: (r) => r.description, hideOnMobile: true },
    ],
    [],
  )

  return (
    <div>
      {embedded ? null : (
        <PageHeader
          title="Kartu Stok"
          description="Riwayat mutasi barang masuk, keluar, dan penyesuaian (data dari backend)."
        />
      )}

      <div className="mb-3 flex flex-wrap gap-3">
        <div className="w-56">
          <Select
            label="Produk"
            value={productId === '' ? '' : String(productId)}
            onChange={(e) => {
              const v = e.target.value
              const next = new URLSearchParams(params)
              if (v) next.set('productId', v)
              else next.delete('productId')
              setParams(next, { replace: true })
              setPage(1)
            }}
            options={[
              { value: '', label: 'Semua' },
              ...(productsQuery.data?.items ?? []).map((p) => ({ value: String(p.id), label: `${p.sku} — ${p.name}` })),
            ]}
          />
        </div>
        <div className="w-40">
          <Select
            label="Jenis"
            value={type}
            onChange={(e) => setType(e.target.value === '' ? '' : (e.target.value as MovementType))}
            options={[
              { value: '', label: 'Semua' },
              { value: 'IN', label: 'Masuk' },
              { value: 'OUT', label: 'Keluar' },
              { value: 'ADJUSTMENT', label: 'Penyesuaian' },
              { value: 'RETURN', label: 'Kembali dari Pasar' },
            ]}
          />
        </div>
        <div className="w-40">
          <Input label="Dari" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div className="w-40">
          <Input label="Sampai" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <div className="w-full max-w-xs">
          <Input
            label="No. Referensi"
            placeholder="mis. PO-2026-0001"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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
          emptyTitle="Belum ada mutasi stok"
          emptyDescription="Mutasi tercatat otomatis dari transaksi yang diposting."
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
