/**
 * Barang Masuk Pasar (/pasar/barang-masuk).
 * Riwayat stok yang dipindahkan ke pasar: movement PSR-* bertipe OUT.
 */
import { useMemo, useState } from 'react'
import { DataTable, PageHeader, Pagination } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { formatDateTimeId, formatNumberId } from '@/lib'
import { useMovementRows } from '@/hooks/useInventory'
import type { MovementRow } from '@/types'

export function BarangMasukPasarPage() {
  const [page, setPage] = useState(1)

  const query = useMovementRows({
    reference: 'PSR',
    movementType: 'OUT',
    page,
    pageSize: 10,
  })

  const columns = useMemo<Array<DataTableColumn<MovementRow>>>(
    () => [
      { key: 'date', header: 'Tanggal', render: (r) => <span className="whitespace-nowrap">{formatDateTimeId(r.createdAt)}</span> },
      { key: 'ref', header: 'No. Referensi', render: (r) => <span className="font-mono text-xs">{r.referenceNumber}</span> },
      { key: 'product', header: 'Produk', render: (r) => r.productName },
      { key: 'qty', header: 'Jumlah', align: 'right', render: (r) => `${formatNumberId(r.quantity)} ${r.unit}` },
      { key: 'desc', header: 'Keterangan', render: (r) => r.description },
    ],
    [],
  )

  return (
    <div>
      <PageHeader
        title="Barang Masuk Pasar"
        description="Riwayat stok yang dipindahkan dari gudang ke pasar."
      />
      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable
          columns={columns}
          rows={query.data?.items}
          getRowKey={(r) => r.id}
          loading={query.isPending}
          error={query.isError ? query.error : undefined}
          onRetry={() => void query.refetch()}
          emptyTitle="Belum ada barang masuk ke pasar"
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
