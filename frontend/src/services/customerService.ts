/** customerService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { customers, nextId } from '@/mocks/db'
import { delay, matches, paginate } from '@/mocks/helpers'
import type { Customer, CustomerInput, ListQuery, Paginated } from '@/types'

export interface CustomerService {
  list(query: ListQuery, status?: 'active' | 'inactive'): Promise<Paginated<Customer>>
  create(input: CustomerInput): Promise<Customer>
  update(id: number, input: CustomerInput): Promise<Customer>
}

class MockCustomerService implements CustomerService {
  async list(query: ListQuery, status?: 'active' | 'inactive'): Promise<Paginated<Customer>> {
    await delay()
    return paginate(
      customers.filter(
        (c) =>
          (status ? c.status === status : true) &&
          (matches(c.name, query.search) || matches(c.phone, query.search)),
      ),
      query,
    )
  }

  async create(input: CustomerInput): Promise<Customer> {
    await delay()
    if (customers.some((c) => c.name.toLowerCase() === input.name.trim().toLowerCase())) {
      throw new Error('Nama pelanggan sudah digunakan.')
    }
    const customer: Customer = {
      id: nextId('customer'),
      name: input.name.trim(),
      phone: input.phone?.trim() || undefined,
      address: input.address?.trim() || undefined,
      status: input.status,
    }
    customers.push(customer)
    return { ...customer }
  }

  async update(id: number, input: CustomerInput): Promise<Customer> {
    await delay()
    const customer = customers.find((c) => c.id === id)
    if (!customer) throw new Error('Pelanggan tidak ditemukan.')
    customer.name = input.name.trim()
    customer.phone = input.phone?.trim() || undefined
    customer.address = input.address?.trim() || undefined
    customer.status = input.status
    return { ...customer }
  }
}

class ApiCustomerService implements CustomerService {
  async list(query: ListQuery, status?: 'active' | 'inactive'): Promise<Paginated<Customer>> {
    const res = await apiRequest<{ items: Customer[]; total: number; page: number; pageSize: number }>(
      '/api/customers',
      { params: { search: query.search, page: query.page, page_size: query.pageSize, status } },
    )
    return { items: res.items, total: res.total, page: res.page, pageSize: res.pageSize }
  }

  async create(input: CustomerInput): Promise<Customer> {
    const res = await apiRequest<{ data: Customer }>('/api/customers', {
      method: 'POST',
      body: { name: input.name, phone: input.phone, address: input.address, status: input.status },
    })
    return res.data
  }

  async update(id: number, input: CustomerInput): Promise<Customer> {
    const res = await apiRequest<{ data: Customer }>(`/api/customers/${id}`, {
      method: 'PUT',
      body: { name: input.name, phone: input.phone, address: input.address, status: input.status },
    })
    return res.data
  }
}

export function getCustomerService(): CustomerService {
  return env.useMock ? new MockCustomerService() : new ApiCustomerService()
}
