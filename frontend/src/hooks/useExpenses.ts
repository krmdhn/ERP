import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getExpenseService } from '@/services/expenseService'
import type { ExpenseFilter, ExpenseInput } from '@/services/expenseService'

const KEY_CATS     = ['expenses', 'categories'] as const
const KEY_EXPENSES = ['expenses', 'list'] as const

export function useExpenseCategories() {
  return useQuery({
    queryKey: KEY_CATS,
    queryFn:  () => getExpenseService().listCategories(),
    staleTime: 60_000,
  })
}

export function useCreateExpenseCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (name: string) => getExpenseService().createCategory(name),
    onSuccess: () => void qc.invalidateQueries({ queryKey: KEY_CATS }),
  })
}

export function useExpenses(filter: ExpenseFilter) {
  return useQuery({
    queryKey: [...KEY_EXPENSES, filter],
    queryFn:  () => getExpenseService().list(filter),
  })
}

export function useCreateExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: ExpenseInput) => getExpenseService().create(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY_EXPENSES })
      void qc.invalidateQueries({ queryKey: ['reports', 'profit'] })
    },
  })
}

export function useUpdateExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: Partial<ExpenseInput> }) =>
      getExpenseService().update(id, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY_EXPENSES })
      void qc.invalidateQueries({ queryKey: ['reports', 'profit'] })
    },
  })
}

export function useDeleteExpense() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => getExpenseService().remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY_EXPENSES })
      void qc.invalidateQueries({ queryKey: ['reports', 'profit'] })
    },
  })
}
