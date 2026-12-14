/**
 * Penyesuaian Stok (PRD 6.7): staff mengajukan, admin menyetujui/menolak.
 * Staff tidak bisa menyetujui pengajuannya sendiri. Pending/rejected tidak
 * mengubah stok.
 */

import { useState, type FormEvent } from 'react'
import { DataTable, PageHeader, Pagination } from '@/components/shared'
import type { DataTableColumn } from '@/components/shared'
import { Button, ConfirmDialog, Input, Modal, Select, Textarea } from '@/components/ui'
import { formatDateTimeId, formatNumberId } from '@/lib'
import { useAuth } from '@/features'
import { useProducts } from '@/hooks/useMaster'
import {
  useAdjustments,
  useCreateAdjustment,
  useReviewAdjustment,
  useStockRows,
} from '@/hooks/useInventory'
import type { StockAdjustment } from '@/types'

export function AdjustmentsPage() {
  const { hasPermission, session } = useAuth()
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(false)
  const [productId, setProductId] = useState<number | ''>('')
  const [physical, setPhysical] = useState('')
  const [reason, setReason] = useState('')
  const [description, setDescription] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [review, setReview] = useState<{ adj: StockAdjustment; approve: boolean } | null>(null)

  const query = useAdjustments({ page, pageSize: 10 })
  const productsQuery = useProducts({ pageSize: 100, status: 'active' })
  const stockQuery = useStockRows({
    productId: productId === '' ? undefined : productId,
    pageSize: 1,
  })
  const create = useCreateAdjustment()
  const reviewMutation = useReviewAdjustment()

  const canRequest = hasPermission('inventory.adjust.request')
  const canApprove = hasPermission('inventory.adjust.approve')
  const currentStock = stockQuery.data?.items.find((s) => s.productId === productId)
  const diff =
    productId !== '' && physical !== ''
      ? Number(physical) - (currentStock?.availableStock ?? 0)
      : null

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (productId === '') {
      setFormError('Produk wajib dipilih.')
      return
    }
    if (physical === '') {
      setFormError('Jumlah fisik wajib diisi.')
      return
    }
    if (!reason.trim()) {
      setFormError('Alasan wajib diisi.')
      return
    }
    create.mutate(
      { productId: Number(productId), physicalCount: Number(physical), reason, description },
      {
        onSuccess: () => {
          setOpen(false)
          setProductId('')
          setPhysical('')
          setReason('')
          setDescription('')
          setFormError(null)
        },
        onError: (err) => setFormError(err instanceof Error ? err.message : 'Gagal menyimpan.'),
      },
    )
  }

  const columns: Array<DataTableColumn<StockAdjustment>> = [
    { key: 'at', header: 'Diajukan', render: (a) => <span className="whitespace-nowrap">{formatDateTimeId(a.createdAt)}</span> },
    {
      key: 'product',
      header: 'Produk',
      render: (a) => productsQuery.data?.items.find((p) => p.id === a.productId)?.name ?? `#${a.productId}`,
    },
    { key: 'sys', header: 'Sistem', align: 'right', render: (a) => formatNumberId(a.currentSystemStock), hideOnMobile: true },
    { key: 'phys', header: 'Fisik', align: 'right', render: (a) => formatNumberId(a.physicalCount) },
    {
      key: 'diff',
      header: 'Selisih',
      align: 'right',
      render: (a) => (
        <span className={a.difference < 0 ? 'text-destructive-600' : a.difference > 0 ? 'text-success-600' : ''}>
          {a.difference > 0 ? '+' : ''}
          {formatNumberId(a.difference)}
        </span>
      ),
    },
    { key: 'reason', header: 'Alasan', render: (a) => a.reason, hideOnMobile: true },
    { key: 'by', header: 'Pengaju', render: (a) => a.requestedBy, hideOnMobile: true },
    {
      key: 'status',
      header: 'Status',
      render: (a) => (
        <span className="inline-flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
              a.status === 'approved'
                ? 'border-success-200 bg-success-100 text-success-800'
                : a.status === 'rejected'
                  ? 'border-destructive-200 bg-destructive-100 text-destructive-800'
                  : 'border-warning-200 bg-warning-100 text-warning-800'
            }`}
          >
            {a.status === 'approved' ? 'Disetujui' : a.status === 'rejected' ? 'Ditolak' : 'Menunggu'}
          </span>
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Aksi',
      align: 'right',
      render: (a) =>
        a.status === 'pending' && canApprove && a.requestedBy !== session?.user.name ? (
          <div className="flex justify-end gap-1.5">
            <Button size="sm" onClick={() => setReview({ adj: a, approve: true })}>
              Setujui
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setReview({ adj: a, approve: false })}>
              Tolak
            </Button>
          </div>
        ) : a.status === 'pending' && a.requestedBy === session?.user.name ? (
          <span className="text-xs text-neutral-400">Menunggu persetujuan admin</span>
        ) : (
          <span className="text-xs text-neutral-400">—</span>
        ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Penyesuaian Stok"
        description="Selisih fisik vs sistem. Disetujui admin; stok berubah hanya setelah persetujuan."
        actions={
          canRequest ? (
            <Button onClick={() => setOpen(true)}>Ajukan Penyesuaian</Button>
          ) : null
        }
      />

      <div className="rounded-lg border border-neutral-200 bg-white">
        <DataTable
          columns={columns}
          rows={query.data?.items}
          getRowKey={(a) => a.id}
          loading={query.isPending}
          error={query.isError ? query.error : undefined}
          onRetry={() => void query.refetch()}
          emptyTitle="Belum ada pengajuan penyesuaian"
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

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Ajukan Penyesuaian Stok"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="adjustment-form" loading={create.isPending}>
              Ajukan
            </Button>
          </>
        }
      >
        <form id="adjustment-form" onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <Select
            label="Produk"
            required
            value={productId === '' ? '' : String(productId)}
            onChange={(e) => setProductId(e.target.value === '' ? '' : Number(e.target.value))}
            options={(productsQuery.data?.items ?? []).map((p) => ({
              value: String(p.id),
              label: `${p.sku} — ${p.name}`,
            }))}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Stok Sistem"
              disabled
              value={currentStock ? `${formatNumberId(currentStock.availableStock)} ${currentStock.baseUnit}` : '—'}
              onChange={() => undefined}
            />
            <Input
              label="Jumlah Fisik"
              type="number"
              min="0"
              required
              value={physical}
              onChange={(e) => setPhysical(e.target.value)}
            />
          </div>
          {diff !== null ? (
            <p className={`text-sm ${diff < 0 ? 'text-destructive-600' : 'text-success-700'}`}>
              Selisih: {diff > 0 ? '+' : ''}
              {formatNumberId(diff)} {currentStock?.baseUnit ?? ''}
            </p>
          ) : null}
          <Input
            label="Alasan"
            required
            placeholder="mis. Hasil stock opname, barang rusak"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Textarea
            label="Keterangan"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          {formError ? (
            <p role="alert" className="text-sm text-destructive-600">
              {formError}
            </p>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={review !== null}
        title={review?.approve ? 'Setujui Penyesuaian' : 'Tolak Penyesuaian'}
        message={
          review?.approve
            ? `Stok akan diperbarui sesuai jumlah fisik (${formatNumberId(review.adj.physicalCount)}). Lanjutkan?`
            : 'Penyesuaian ini akan ditolak. Stok tidak berubah.'
        }
        destructive={review?.approve === false}
        confirmLabel={review?.approve ? 'Setujui' : 'Tolak'}
        loading={reviewMutation.isPending}
        onCancel={() => setReview(null)}
        onConfirm={() => {
          if (!review) return
          reviewMutation.mutate(
            { id: review.adj.id, approve: review.approve },
            {
              onSuccess: () => setReview(null),
              onError: () => setReview(null),
            },
          )
        }}
      />
    </div>
  )
}
