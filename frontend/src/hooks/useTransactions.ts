/** Purchase & sales hooks. */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getPurchaseService, getSalesService } from '@/services'
import { useAuth } from '@/features'
import type {
  ListQuery,
  PurchaseInput,
  PurchaseStatus,
  SalesInput,
  SalesStatus,
  User,
} from '@/types'

const TX_KEY = ['transactions'] as const
// Stok dan lonceng stok-menipis harus ikut segar setelah transaksi.
const INVENTORY_KEY = ['inventory'] as const
const DASHBOARD_KEY = ['dashboard'] as const

export function usePurchases(query: ListQuery = {}, status?: PurchaseStatus) {
  return useQuery({
    queryKey: ['transactions', 'purchases', query, status],
    queryFn: () => getPurchaseService().list(query, status),
  })
}

export function usePurchase(id: number | null) {
  return useQuery({
    queryKey: ['transactions', 'purchase', id],
    queryFn: () => getPurchaseService().get(id as number),
    enabled: id !== null,
  })
}

export function useSales(query: ListQuery = {}, status?: SalesStatus, location?: string) {
  return useQuery({
    queryKey: ['transactions', 'sales', query, status, location],
    queryFn: () => getSalesService().list(query, status, location),
  })
}

export function useSale(id: number | null) {
  return useQuery({
    queryKey: ['transactions', 'sale', id],
    queryFn: () => getSalesService().get(id as number),
    enabled: id !== null,
  })
}

export function useCreatePurchase() {
  const { session } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: PurchaseInput) =>
      getPurchaseService().create(input, session?.user as unknown as User),
    onSuccess: () => void qc.invalidateQueries({ queryKey: TX_KEY }),
  })
}

export function usePurchaseAction() {
  const { session } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: number
      action: 'post' | 'receive' | 'cancel'
    }) => {
      const svc = getPurchaseService()
      const user = session?.user as unknown as User
      if (action === 'post') return svc.post(id, user)
      if (action === 'receive') return svc.receive(id, user)
      return svc.cancel(id, user)
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: TX_KEY }),
  })
}

export function useCreateSale() {
  const { session } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: SalesInput) =>
      getSalesService().create(input, session?.user as unknown as User),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: TX_KEY })
      void qc.invalidateQueries({ queryKey: INVENTORY_KEY })
      void qc.invalidateQueries({ queryKey: DASHBOARD_KEY })
    },
  })
}

export function useSalesAction() {
  const { session } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: number
      action: 'post' | 'cancel'
    }) => {
      const svc = getSalesService()
      const user = session?.user as unknown as User
      if (action === 'post') return svc.post(id, user)
      return svc.cancel(id, user)
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: TX_KEY })
      void qc.invalidateQueries({ queryKey: INVENTORY_KEY })
      void qc.invalidateQueries({ queryKey: DASHBOARD_KEY })
    },
  })
}
