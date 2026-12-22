/**
 * Tampilan faktur penjualan — layout A4, multi-halaman saat cetak.
 * Info perusahaan dari CompanySetting via API.
 */

import type { InvoiceDetail } from '@/types'
import { formatDateId, formatRupiah } from '@/lib'

export function InvoiceView({ invoice }: { invoice: InvoiceDetail }) {
  return (
    <div className="invoice-print bg-white text-neutral-900">

      {/* ── Header: perusahaan + nomor faktur ── */}
      <div className="flex items-start justify-between gap-4 border-b border-neutral-300 pb-4">
        <div>
          <h1 className="text-xl font-bold">FAKTUR PENJUALAN</h1>
          {invoice.companyName && (
            <p className="mt-1 font-semibold text-sm">{invoice.companyName}</p>
          )}
          {invoice.companyAddress && (
            <p className="text-sm text-neutral-600">{invoice.companyAddress}</p>
          )}
          {invoice.companyPhone && (
            <p className="text-sm text-neutral-600">Telp: {invoice.companyPhone}</p>
          )}
        </div>
        <div className="text-right text-sm">
          <p className="font-mono font-semibold">{invoice.invoiceNumber}</p>
          <p className="text-neutral-500">{formatDateId(invoice.issuedAt)}</p>
          <p className="text-neutral-500">Ref: {invoice.salesNumber}</p>
        </div>
      </div>

      {/* ── Kepada ── */}
      <div className="mt-4 text-sm">
        <p className="font-semibold">Kepada:</p>
        <p>{invoice.customerName}</p>
        {invoice.customerAddress && (
          <p className="text-neutral-600">{invoice.customerAddress}</p>
        )}
      </div>

      {/* ── Tabel item ── */}
      <table className="mt-6 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-neutral-300 text-left">
            <th className="py-2 pr-2 font-semibold">Produk</th>
            <th className="py-2 pr-2 text-right font-semibold">Jumlah</th>
            <th className="py-2 pr-2 font-semibold">Sat.</th>
            <th className="py-2 pr-2 text-right font-semibold">Harga</th>
            <th className="py-2 text-right font-semibold">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item, i) => (
            <tr key={i} className="border-b border-neutral-100">
              <td className="py-2 pr-2">{item.productName}</td>
              <td className="py-2 pr-2 text-right">{item.quantity}</td>
              <td className="py-2 pr-2">{item.unit}</td>
              <td className="py-2 pr-2 text-right">{formatRupiah(item.unitPrice)}</td>
              <td className="py-2 text-right font-medium">{formatRupiah(item.subtotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* ── Total ── */}
      <div className="mt-4 flex justify-end">
        <div className="w-64 text-sm">
          <div className="flex justify-between border-t border-neutral-300 py-2">
            <span className="font-semibold">Total</span>
            <span className="text-base font-bold">{formatRupiah(invoice.totalAmount)}</span>
          </div>
        </div>
      </div>

      {/* ── Tanda tangan ── */}
      <div className="mt-12 flex justify-between text-sm">
        <div className="text-center">
          <div className="mb-12 h-px w-40 border-b border-neutral-400" />
          <p>Hormat kami,</p>
          <p className="font-semibold">{invoice.companyName ?? ''}</p>
        </div>
        <div className="text-center">
          <div className="mb-12 h-px w-40 border-b border-neutral-400" />
          <p>Penerima,</p>
          <p className="font-semibold">{invoice.customerName}</p>
        </div>
      </div>

    </div>
  )
}
