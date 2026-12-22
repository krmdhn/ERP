/** Detail Penjualan + aksi post/batal + preview & cetak faktur. */

import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/shared'
import { Badge, Button, ConfirmDialog, LoadingIndicator, Modal } from '@/components/ui'
import { formatDateId, formatNumberId, formatRupiah } from '@/lib'
import { useAuth } from '@/features'
import { useSale, useSalesAction } from '@/hooks/useTransactions'
import { useInvoice } from '@/hooks/useInvoice'
import { InvoiceView } from './InvoiceView'
import type { SalesStatus } from '@/types'

const STATUS_VARIANT: Record<SalesStatus, 'success' | 'neutral' | 'destructive'> = {
  DRAFT: 'neutral',
  COMPLETED: 'success',
  CANCELLED: 'destructive',
}

export function SalesDetailPage({ location: locModule }: { location?: 'gudang' | 'pasar' }) {
  const { id } = useParams<{ id: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const { hasPermission } = useAuth()
  const query = useSale(id ? Number(id) : null)
  const invoiceQuery = useInvoice(query.data?.status === 'COMPLETED' && id ? Number(id) : null)
  const action = useSalesAction()
  const [confirm, setConfirm] = useState<'post' | 'cancel' | null>(null)
  const [invoiceOpenUser, setInvoiceOpenUser] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const backPath = locModule === 'pasar' ? '/pasar/penjualan' : '/sales'

  const autoPrint = searchParams.get('print') === '1'
  const printedRef = useRef(false)

  // ?print=1 → modal faktur terbuka otomatis saat data COMPLETED (derived, tanpa setState di efek)
  const invoiceOpen =
    invoiceOpenUser || (autoPrint && query.data?.status === 'COMPLETED')

  // Faktur siap → trigger window.print() sekali, lalu bersihkan param
  useEffect(() => {
    if (autoPrint && invoiceOpen && invoiceQuery.data && !printedRef.current) {
      printedRef.current = true
      const t = window.setTimeout(() => {
        window.print()
        setSearchParams({}, { replace: true })
      }, 150)
      return () => window.clearTimeout(t)
    }
  }, [autoPrint, invoiceOpen, invoiceQuery.data, setSearchParams])

  const canManage = hasPermission('sales.manage')
  const canInvoice = hasPermission('sales.invoice')

  const run = (act: 'post' | 'cancel') => {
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
        <Link to={backPath}>
          <Button variant="secondary">Kembali ke daftar</Button>
        </Link>
      </div>
    )
  }

  const so = query.data

  return (
    <div>
      <PageHeader
        title={`Penjualan ${so.salesNumber}`}
        description={`Pelanggan ${so.customerName} — ${formatDateId(so.date)} — ${so.location === 'pasar' ? 'Pasar' : 'Gudang'}`}
        actions={
          <Link to={backPath}>
            <Button variant="secondary">Kembali</Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Badge variant={STATUS_VARIANT[so.status]}>{so.status}</Badge>
        <Badge variant={so.location === 'pasar' ? 'warning' : 'neutral'}>
          {so.location === 'pasar' ? 'Pasar' : 'Gudang'}
        </Badge>
        <span className="text-xs text-neutral-500">Dibuat oleh {so.createdBy}</span>
        {canManage && so.status === 'DRAFT' ? (
          <Button size="sm" onClick={() => setConfirm('post')}>
            Posting
          </Button>
        ) : null}
        {canManage && so.status === 'DRAFT' ? (
          <Button size="sm" variant="destructive" onClick={() => setConfirm('cancel')}>
            Batalkan
          </Button>
        ) : null}
        {canInvoice && so.status === 'COMPLETED' ? (
          <Button size="sm" onClick={() => setInvoiceOpenUser(true)}>
            Lihat Faktur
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
              <th scope="col" className="px-4 py-2.5 text-right">Harga Jual</th>
              <th scope="col" className="px-4 py-2.5 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {so.items.map((item, i) => (
              <tr key={i}>
                <td className="px-4 py-2.5 font-medium text-neutral-900">{item.productName}</td>
                <td className="px-4 py-2.5">{formatNumberId(item.quantity)} {item.unit}</td>
                <td className="px-4 py-2.5 text-neutral-500">×{formatNumberId(item.conversionFactor)}</td>
                <td className="px-4 py-2.5">{formatNumberId(item.quantity * item.conversionFactor)}</td>
                <td className="px-4 py-2.5 text-right">{formatRupiah(item.sellingPrice)}</td>
                <td className="px-4 py-2.5 text-right font-medium">{formatRupiah(item.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white p-4">
        <div className="text-sm text-neutral-500">
          <p>Total item: {formatNumberId(so.items.length)} baris</p>
          {so.notes ? <p>Catatan: {so.notes}</p> : null}
        </div>
        <p className="text-lg font-bold text-neutral-900">{formatRupiah(so.totalAmount)}</p>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'post' ? 'Posting Penjualan' : 'Batalkan Penjualan'}
        message={
          confirm === 'post'
            ? 'Stok akan divalidasi dan dikurangi setelah posting berhasil. Lanjutkan?'
            : 'Draft ini akan dibatalkan. Stok tidak berubah. Lanjutkan?'
        }
        destructive={confirm === 'cancel'}
        loading={action.isPending}
        onCancel={() => setConfirm(null)}
        onConfirm={() => confirm && run(confirm)}
      />

      <Modal
        open={invoiceOpen}
        onClose={() => setInvoiceOpenUser(false)}
        title="Faktur Penjualan"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setInvoiceOpenUser(false)}>
              Tutup
            </Button>
            <Button
              onClick={() => window.print()}
              disabled={!invoiceQuery.data}
            >
              Cetak / Print
            </Button>
          </>
        }
      >
        {invoiceQuery.isPending ? (
          <div className="flex justify-center py-8">
            <LoadingIndicator label="Menyiapkan faktur" />
          </div>
        ) : invoiceQuery.isError ? (
          <p role="alert" className="text-sm text-destructive-600">
            {(invoiceQuery.error as Error).message}
          </p>
        ) : invoiceQuery.data ? (
          <InvoiceView invoice={invoiceQuery.data} />
        ) : null}
        <p className="no-print mt-3 text-xs text-neutral-500">
          Unduh PDF menyusul setelah backend menyediakan layanan pembuatan PDF.
        </p>
      </Modal>
    </div>
  )
}
