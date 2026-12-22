/** User management hooks. */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getUserService } from '@/services'
import type { CreateUserInput, ChangePasswordInput } from '@/services/userService'
import type { ListQuery } from '@/types'

export function useUsers(query: ListQuery = {}) {
  return useQuery({
    queryKey: ['users', query],
    queryFn: () => getUserService().list(query),
  })
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateUserInput) => getUserService().create(input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

export function useResetPassword() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, password }: { id: number; password: string }) =>
      getUserService().resetPassword(id, password),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

export function useUpdateUserStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'active' | 'inactive' }) =>
      getUserService().updateStatus(id, status),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => getUserService().changePassword(input),
  })
}
