/** Invoice hook (PRD 6.10). */

import { useQuery } from '@tanstack/react-query'
import { getInvoiceService } from '@/services'

export function useInvoice(salesOrderId: number | null) {
  return useQuery({
    queryKey: ['invoice', salesOrderId],
    queryFn: () => getInvoiceService().getForSalesOrder(salesOrderId as number),
    enabled: salesOrderId !== null,
    retry: false,
  })
}
