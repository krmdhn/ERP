/** Master data hooks (React Query). */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  getCategoryService,
  getCustomerService,
  getProductService,
  getSupplierService,
  getUnitService,
} from '@/services'
import type {
  CategoryInput,
  CustomerInput,
  ListQuery,
  ProductInput,
  ProductStatus,
  SupplierInput,
  UnitInput,
} from '@/types'
import type { ProductFilter } from '@/services/productService'

const LIST_KEY = ['master'] as const

export function useCategories(query: ListQuery = {}) {
  return useQuery({
    queryKey: ['master', 'categories', query],
    queryFn: () => getCategoryService().list(query),
  })
}

export function useUnits(query: ListQuery = {}) {
  return useQuery({
    queryKey: ['master', 'units', query],
    queryFn: () => getUnitService().list(query),
  })
}

export function useSuppliers(query: ListQuery = {}) {
  return useQuery({
    queryKey: ['master', 'suppliers', query],
    queryFn: () => getSupplierService().list(query),
  })
}

export function useCustomers(query: ListQuery = {}) {
  return useQuery({
    queryKey: ['master', 'customers', query],
    queryFn: () => getCustomerService().list(query),
  })
}

export function useProducts(filter: ProductFilter = {}) {
  return useQuery({
    queryKey: ['master', 'products', filter],
    queryFn: () => getProductService().list(filter),
  })
}

export function useProduct(id: number | null) {
  return useQuery({
    queryKey: ['master', 'product', id],
    queryFn: () => getProductService().get(id as number),
    enabled: id !== null,
  })
}

export function useSaveCategory() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: CategoryInput }) =>
      id ? getCategoryService().update(id, input) : getCategoryService().create(input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: LIST_KEY }),
  })
}

export function useSaveUnit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: UnitInput }) =>
      id ? getUnitService().update(id, input) : getUnitService().create(input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: LIST_KEY }),
  })
}

export function useSaveSupplier() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: SupplierInput }) =>
      id ? getSupplierService().update(id, input) : getSupplierService().create(input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: LIST_KEY }),
  })
}

export function useSaveCustomer() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: CustomerInput }) =>
      id ? getCustomerService().update(id, input) : getCustomerService().create(input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: LIST_KEY }),
  })
}

export function useSaveProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id?: number; input: ProductInput }) =>
      id ? getProductService().update(id, input) : getProductService().create(input),
    onSuccess: () => void qc.invalidateQueries({ queryKey: LIST_KEY }),
  })
}

export function useSetProductStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: ProductStatus }) =>
      getProductService().setStatus(id, status),
    onSuccess: () => void qc.invalidateQueries({ queryKey: LIST_KEY }),
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => getProductService().remove(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: LIST_KEY }),
  })
}
