/** Google Sheets integration hook (status dari backend; tidak ada koneksi palsu). */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getIntegrationService } from '@/services'

export function useIntegrationStatus() {
  return useQuery({
    queryKey: ['integration', 'status'],
    queryFn: () => getIntegrationService().getStatus(),
  })
}

export function useSyncNow() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (category: 'inventory' | 'purchases' | 'sales') =>
      getIntegrationService().syncNow(category),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['integration'] }),
  })
}

export function useRetrySync() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (entryId: number) => getIntegrationService().retry(entryId),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['integration'] }),
  })
}
