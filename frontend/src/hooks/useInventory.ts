/** Inventory hooks. */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getInventoryService } from '@/services'
import { useAuth } from '@/features'
import type {
  AdjustmentInput,
  ListQuery,
  MovementFilter,
  StockFilter,
  StockInInput,
  User,
} from '@/types'

const INVENTORY_KEY = ['inventory'] as const
const DASHBOARD_KEY = ['dashboard'] as const

export function useStockRows(filter: StockFilter = {}) {
  return useQuery({
    queryKey: ['inventory', 'stock', filter],
    queryFn: () => getInventoryService().stockRows(filter),
  })
}

export function useMovementRows(filter: MovementFilter = {}) {
  return useQuery({
    queryKey: ['inventory', 'movements', filter],
    queryFn: () => getInventoryService().movementRows(filter),
  })
}

export function useAdjustments(query: ListQuery = {}) {
  return useQuery({
    queryKey: ['inventory', 'adjustments', query],
    queryFn: () => getInventoryService().adjustments(query),
  })
}

export function useStockIn() {
  const { session } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: StockInInput) =>
      getInventoryService().stockIn(input, session!.user as unknown as User),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INVENTORY_KEY })
      void qc.invalidateQueries({ queryKey: DASHBOARD_KEY })
    },
  })
}

export function useCreateAdjustment() {
  const { session } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: AdjustmentInput) =>
      getInventoryService().createAdjustment(input, session!.user as unknown as User),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INVENTORY_KEY })
      void qc.invalidateQueries({ queryKey: DASHBOARD_KEY })
    },
  })
}

export function useMarketTransfer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: import('@/types').MarketTransferInput) =>
      getInventoryService().marketTransfer(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: INVENTORY_KEY })
      void qc.invalidateQueries({ queryKey: DASHBOARD_KEY })
    },
  })
}
