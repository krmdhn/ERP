/** invoiceService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { customers, products, sales, units } from '@/mocks/db'
import { delay } from '@/mocks/helpers'
import type { InvoiceDetail } from '@/types'

export interface InvoiceService {
  getForSalesOrder(salesOrderId: number): Promise<InvoiceDetail>
}

class MockInvoiceService implements InvoiceService {
  async getForSalesOrder(salesOrderId: number): Promise<InvoiceDetail> {
    await delay()
    const so = sales.find((s) => s.id === salesOrderId)
    if (!so) throw new Error('Transaksi penjualan tidak ditemukan.')
    if (so.status !== 'COMPLETED') {
      throw new Error('Faktur hanya tersedia untuk transaksi yang telah diposting.')
    }
    const customer = customers.find((c) => c.id === so.customerId)
    return {
      invoiceNumber: `INV-${so.salesNumber.slice(3)}`,
      salesOrderId: so.id,
      salesNumber: so.salesNumber,
      issuedAt: `${so.date}T00:00:00+07:00`,
      customerName: customer?.name ?? '—',
      customerAddress: customer?.address,
      items: so.items.map((item) => ({
        productName: products.find((p) => p.id === item.productId)?.name ?? '—',
        quantity: item.quantity,
        unit: units.find((u) => u.id === item.unitId)?.abbreviation ?? '?',
        unitPrice: item.sellingPrice,
        subtotal: item.subtotal,
      })),
      totalAmount: so.totalAmount,
    }
  }
}

class ApiInvoiceService implements InvoiceService {
  async getForSalesOrder(salesOrderId: number): Promise<InvoiceDetail> {
    const res = await apiRequest<{ data: InvoiceDetail }>(`/api/sales/${salesOrderId}/invoice`)
    return res.data
  }
}

export function getInvoiceService(): InvoiceService {
  return env.useMock ? new MockInvoiceService() : new ApiInvoiceService()
}
