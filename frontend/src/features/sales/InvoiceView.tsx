/**
 * Tampilan faktur (PRD 6.10): nilai dari transaksi yang telah diposting.
 * Info perusahaan menunggu konfigurasi (PRD 13.2) — placeholder jelas,
 * tanpa data fiktif. Layout cetak A4 via kelas .invoice-print.
 */

import type { InvoiceDetail } from '@/types'
import { formatDateId, formatRupiah } from '@/lib'

export function InvoiceView({ invoice }: { invoice: InvoiceDetail }) {
  return (
    <div className="invoice-print bg-white text-neutral-900">
      <div className="flex items-start justify-between gap-4 border-b border-neutral-300 pb-4">
        <div>
          <h1 className="text-xl font-bold">FAKTUR PENJUALAN</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Informasi perusahaan belum dikonfigurasi (menunggu persetujuan data resmi).
          </p>
        </div>
        <div className="text-right text-sm">
          <p className="font-mono font-semibold">{invoice.invoiceNumber}</p>
          <p className="text-neutral-500">{formatDateId(invoice.issuedAt)}</p>
          <p className="text-neutral-500">Ref: {invoice.salesNumber}</p>
        </div>
      </div>

      <div className="mt-4 text-sm">
        <p className="font-semibold">Kepada:</p>
        <p>{invoice.customerName}</p>
        {invoice.customerAddress ? <p className="text-neutral-500">{invoice.customerAddress}</p> : null}
      </div>

      <table className="mt-6 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-neutral-300 text-left">
            <th className="py-2 pr-2 font-semibold">Produk</th>
            <th className="py-2 pr-2 text-right font-semibold">Jumlah</th>
            <th className="py-2 pr-2 font-semibold">Satuan</th>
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

      <div className="mt-4 flex justify-end">
        <div className="w-64 text-sm">
          <div className="flex justify-between border-t border-neutral-300 py-1.5">
            <span className="text-neutral-500">Total</span>
            <span className="text-base font-bold">{formatRupiah(invoice.totalAmount)}</span>
          </div>
          <p className="mt-1 text-xs text-neutral-500">
            Pajak, diskon, dan informasi bank tidak ditampilkan karena belum disediakan
            konfigurasi resminya.
          </p>
        </div>
      </div>
    </div>
  )
}
