/** User management hooks (mock, API PENDING). */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getUserService } from '@/services'
import type { ListQuery, Role } from '@/types'

export function useUsers(query: ListQuery = {}) {
  return useQuery({
    queryKey: ['users', query],
    queryFn: () => getUserService().list(query),
  })
}

export function useUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      role,
      status,
    }: {
      id: number
      role?: Role
      status?: 'active' | 'inactive'
    }) => {
      const svc = getUserService()
      if (role) return svc.updateRole(id, role)
      return svc.updateStatus(id, status as 'active' | 'inactive')
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['users'] }),
  })
}
