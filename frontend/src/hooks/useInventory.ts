/** Inventory hooks. */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getInventoryService } from '@/services'
import { useAuth } from '@/features'
import type {
  AdjustmentInput,
  ListQuery,
  MovementFilter,
  StockFilter,
  User,
} from '@/types'

const INVENTORY_KEY = ['inventory'] as const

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

export function useCreateAdjustment() {
  const { session } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: AdjustmentInput) =>
      getInventoryService().createAdjustment(input, (session?.user ?? null) as unknown as User),
    onSuccess: () => void qc.invalidateQueries({ queryKey: INVENTORY_KEY }),
  })
}

export function useReviewAdjustment() {
  const { session } = useAuth()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      approve,
    }: {
      id: number
      approve: boolean
    }) => {
      const user = (session?.user ?? null) as unknown as User
      return approve
        ? getInventoryService().approveAdjustment(id, user)
        : getInventoryService().rejectAdjustment(id, user)
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: INVENTORY_KEY }),
  })
}
