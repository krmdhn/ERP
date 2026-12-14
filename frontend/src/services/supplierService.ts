/** supplierService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { suppliers, nextId } from '@/mocks/db'
import { delay, matches, paginate } from '@/mocks/helpers'
import type { ListQuery, Paginated, Supplier, SupplierInput } from '@/types'

export interface SupplierService {
  list(query: ListQuery, status?: 'active' | 'inactive'): Promise<Paginated<Supplier>>
  create(input: SupplierInput): Promise<Supplier>
  update(id: number, input: SupplierInput): Promise<Supplier>
}

class MockSupplierService implements SupplierService {
  async list(query: ListQuery, status?: 'active' | 'inactive'): Promise<Paginated<Supplier>> {
    await delay()
    return paginate(
      suppliers.filter(
        (s) =>
          (status ? s.status === status : true) &&
          (matches(s.name, query.search) || matches(s.contactPerson, query.search) || matches(s.phone, query.search)),
      ),
      query,
    )
  }

  async create(input: SupplierInput): Promise<Supplier> {
    await delay()
    if (suppliers.some((s) => s.name.toLowerCase() === input.name.trim().toLowerCase())) {
      throw new Error('Nama supplier sudah digunakan.')
    }
    const supplier: Supplier = {
      id: nextId('supplier'),
      name: input.name.trim(),
      contactPerson: input.contactPerson?.trim() || undefined,
      phone: input.phone?.trim() || undefined,
      address: input.address?.trim() || undefined,
      status: input.status,
    }
    suppliers.push(supplier)
    return { ...supplier }
  }

  async update(id: number, input: SupplierInput): Promise<Supplier> {
    await delay()
    const supplier = suppliers.find((s) => s.id === id)
    if (!supplier) throw new Error('Supplier tidak ditemukan.')
    supplier.name = input.name.trim()
    supplier.contactPerson = input.contactPerson?.trim() || undefined
    supplier.phone = input.phone?.trim() || undefined
    supplier.address = input.address?.trim() || undefined
    supplier.status = input.status
    return { ...supplier }
  }
}

class ApiSupplierService implements SupplierService {
  async list(query: ListQuery, status?: 'active' | 'inactive'): Promise<Paginated<Supplier>> {
    const res = await apiRequest<{ items: Supplier[]; total: number; page: number; pageSize: number }>(
      '/api/suppliers',
      { params: { search: query.search, page: query.page, page_size: query.pageSize, status } },
    )
    return { items: res.items.map(this.mapSupplier), total: res.total, page: res.page, pageSize: res.pageSize }
  }

  async create(input: SupplierInput): Promise<Supplier> {
    const res = await apiRequest<{ data: Supplier }>('/api/suppliers', {
      method: 'POST',
      body: { name: input.name, contact_person: input.contactPerson, phone: input.phone, address: input.address, status: input.status },
    })
    return this.mapSupplier(res.data)
  }

  async update(id: number, input: SupplierInput): Promise<Supplier> {
    const res = await apiRequest<{ data: Supplier }>(`/api/suppliers/${id}`, {
      method: 'PUT',
      body: { name: input.name, contact_person: input.contactPerson, phone: input.phone, address: input.address, status: input.status },
    })
    return this.mapSupplier(res.data)
  }

  private mapSupplier(s: Supplier): Supplier {
    return {
      id: s.id,
      name: s.name,
      contactPerson: ((s as unknown as Record<string, unknown>).contact_person ?? s.contactPerson) as string | undefined,
      phone: s.phone,
      address: s.address,
      status: s.status,
    }
  }
}

export function getSupplierService(): SupplierService {
  return env.useMock ? new MockSupplierService() : new ApiSupplierService()
}
