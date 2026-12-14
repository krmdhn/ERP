/** Detail Pembelian: item, total, status, aksi post/terima/batal. */

import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PageHeader } from '@/components/shared'
import { Badge, Button, ConfirmDialog, LoadingIndicator } from '@/components/ui'
import { formatDateId, formatNumberId, formatRupiah } from '@/lib'
import { useAuth } from '@/features'
import { usePurchase, usePurchaseAction } from '@/hooks/useTransactions'
import type { PurchaseStatus } from '@/types'

const STATUS_VARIANT: Record<PurchaseStatus, 'success' | 'warning' | 'info' | 'neutral' | 'destructive'> = {
  DRAFT: 'neutral',
  WAITING_RECEIPT: 'warning',
  RECEIVED: 'info',
  COMPLETED: 'success',
  CANCELLED: 'destructive',
}

export function PurchaseDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { hasPermission } = useAuth()
  const query = usePurchase(id ? Number(id) : null)
  const action = usePurchaseAction()
  const [confirm, setConfirm] = useState<'post' | 'receive' | 'cancel' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const canManage = hasPermission('purchases.manage')

  const run = (act: 'post' | 'receive' | 'cancel') => {
    if (!id) return
    action.mutate(
      { id: Number(id), action: act },
      {
        onSuccess: () => {
          setConfirm(null)
          setError(null)
        },
        onError: (e) => {
          setConfirm(null)
          setError(e instanceof Error ? e.message : 'Aksi gagal.')
        },
      },
    )
  }

  if (query.isPending) {
    return (
      <div className="flex justify-center py-16">
        <LoadingIndicator label="Memuat transaksi" />
      </div>
    )
  }

  if (query.isError || !query.data) {
    return (
      <div className="py-8 text-center">
        <p className="mb-3 text-sm text-destructive-600">
          {query.isError ? (query.error as Error).message : 'Transaksi tidak ditemukan.'}
        </p>
        <Link to="/purchases">
          <Button variant="secondary">Kembali ke daftar</Button>
        </Link>
      </div>
    )
  }

  const po = query.data

  return (
    <div>
      <PageHeader
        title={`Pembelian ${po.purchaseNumber}`}
        description={`Supplier ${po.supplierName} — ${formatDateId(po.date)}`}
        actions={
          <Link to="/purchases">
            <Button variant="secondary">Kembali</Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge variant={STATUS_VARIANT[po.status]}>{po.status}</Badge>
        <span className="text-xs text-neutral-500">Dibuat oleh {po.createdBy}</span>
        {canManage && po.status === 'DRAFT' ? (
          <Button size="sm" onClick={() => setConfirm('post')}>
            Posting
          </Button>
        ) : null}
        {canManage && po.status === 'WAITING_RECEIPT' ? (
          <Button size="sm" onClick={() => setConfirm('receive')}>
            Terima Barang
          </Button>
        ) : null}
        {canManage && (po.status === 'DRAFT' || po.status === 'WAITING_RECEIPT') ? (
          <Button size="sm" variant="destructive" onClick={() => setConfirm('cancel')}>
            Batalkan
          </Button>
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="mb-4 rounded-md bg-destructive-50 px-3 py-2 text-sm text-destructive-700">
          {error}
        </p>
      ) : null}

      <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              <th scope="col" className="px-4 py-2.5">Produk</th>
              <th scope="col" className="px-4 py-2.5">Jumlah</th>
              <th scope="col" className="px-4 py-2.5">Faktor</th>
              <th scope="col" className="px-4 py-2.5">Setara Dasar</th>
              <th scope="col" className="px-4 py-2.5 text-right">Harga Beli</th>
              <th scope="col" className="px-4 py-2.5 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {po.items.map((item, i) => (
              <tr key={i}>
                <td className="px-4 py-2.5 font-medium text-neutral-900">{item.productName}</td>
                <td className="px-4 py-2.5">{formatNumberId(item.quantity)} {item.unit}</td>
                <td className="px-4 py-2.5 text-neutral-500">×{formatNumberId(item.conversionFactor)}</td>
                <td className="px-4 py-2.5">{formatNumberId(item.quantity * item.conversionFactor)}</td>
                <td className="px-4 py-2.5 text-right">{formatRupiah(item.purchasePrice)}</td>
                <td className="px-4 py-2.5 text-right font-medium">{formatRupiah(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white p-4">
        <div className="text-sm text-neutral-500">
          <p>Total item: {formatNumberId(po.items.length)} baris</p>
          {po.notes ? <p>Catatan: {po.notes}</p> : null}
          {po.supplierInvoiceNumber ? <p>No. faktur supplier: {po.supplierInvoiceNumber}</p> : null}
        </div>
        <p className="text-lg font-bold text-neutral-900">{formatRupiah(po.totalAmount)}</p>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title={
          confirm === 'receive'
            ? 'Terima Barang'
            : confirm === 'post'
              ? 'Posting Pembelian'
              : 'Batalkan Pembelian'
        }
        message={
          confirm === 'receive'
            ? 'Stok akan bertambah sesuai jumlah diterima dan mutasi masuk dicatat. Lanjutkan?'
            : confirm === 'post'
              ? 'Transaksi akan diproses dan menunggu penerimaan barang. Lanjutkan?'
              : 'Transaksi ini akan dibatalkan. Stok tidak berubah. Lanjutkan?'
        }
        destructive={confirm === 'cancel'}
        confirmLabel="Ya, Lanjutkan"
        loading={action.isPending}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && run(confirm)}
      />
    </div>
  )
}
