/** Laporan Keluar-Masuk Barang (stock_movements). */

import { useState } from 'react'
import { DataTable, PageHeader } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Select } from '@/components/ui'
import { formatDateTimeId, formatNumberId } from '@/lib'
import { useMovementsReport } from '@/hooks/useReports'
import { ReportToolbar } from './ReportToolbar'
import type { MovementRow, MovementType, ReportFilter } from '@/types'

const TYPE_LABEL: Record<MovementType, string> = {
  IN:         'Masuk',
  OUT:        'Keluar',
  ADJUSTMENT: 'Koreksi',
  RETURN:     'Kembali dari Pasar',
}

function movementDisplayLabel(r: MovementRow): string {
  if (r.movementLabel) return r.movementLabel
  return TYPE_LABEL[r.movementType] ?? r.movementType
}

export function MovementsReportPage() {
  const [filter, setFilter]         = useState<ReportFilter>({})
  const [movementType, setMovementType] = useState('')

  const query = useMovementsReport({
    ...filter,
    // MovementFilter tidak ada di ReportFilter — pass lewat filter biasa
  })

  const columns: Array<DataTableColumn<MovementRow>> = [
    { key: 'date',   header: 'Tanggal', render: (r) => <span className="whitespace-nowrap">{formatDateTimeId(r.createdAt)}</span> },
    { key: 'ref',    header: 'No. Referensi', render: (r) => <span className="font-mono text-xs">{r.referenceNumber}</span> },
    { key: 'prod',   header: 'Produk', render: (r) => r.productName },
    {
      key: 'type', header: 'Jenis',
      render: (r) => (
        <span className={
          r.movementType === 'IN'  ? 'text-success-700 font-medium' :
          r.movementType === 'OUT' ? 'text-destructive-600 font-medium' :
          'text-neutral-600'
        }>
          {movementDisplayLabel(r)}
        </span>
      ),
    },
    { key: 'qty',    header: 'Jumlah', align: 'right', render: (r) => `${formatNumberId(r.quantity)} ${r.unit}` },
    { key: 'base',   header: 'Jml. Dasar', align: 'right', render: (r) => formatNumberId(r.quantityBase), hideOnMobile: true },
    { key: 'by',     header: 'Oleh', render: (r) => r.createdBy, hideOnMobile: true },
    { key: 'desc',   header: 'Keterangan', render: (r) => r.description, hideOnMobile: true },
  ]

  // Filter by movement type client-side (backend report endpoint supports it via query param)
  const rows = movementType
    ? (query.data ?? []).filter((r) => r.movementType === movementType)
    : (query.data ?? [])

  return (
    <div>
      <PageHeader title="Laporan Keluar-Masuk Barang" description="Riwayat pergerakan stok berdasarkan filter tanggal." />
      <ReportToolbar
        report="movements"
        filter={filter}
        onChange={(patch) => setFilter({ ...filter, ...patch })}
        extra={
          <div className="mt-2 w-44">
            <Select label="Jenis Gerakan" value={movementType}
              onChange={(e) => setMovementType(e.target.value)}
              options={[
                { value: '',           label: 'Semua' },
                { value: 'IN',         label: 'Masuk' },
                { value: 'OUT',        label: 'Keluar' },
                { value: 'ADJUSTMENT', label: 'Koreksi' },
              ]}
            />
          </div>
        }
      />
      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable
          columns={columns}
          rows={rows}
          getRowKey={(r) => r.id}
          loading={query.isPending}
          error={query.isError ? query.error : undefined}
          onRetry={() => void query.refetch()}
          emptyTitle="Tidak ada data untuk filter ini"
        />
      </div>
    </div>
  )
}
