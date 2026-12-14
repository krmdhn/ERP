/** categoryService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { categories, nextId } from '@/mocks/db'
import { delay, matches, paginate } from '@/mocks/helpers'
import type { Category, CategoryInput, ListQuery, Paginated } from '@/types'

export interface CategoryService {
  list(query: ListQuery): Promise<Paginated<Category>>
  create(input: CategoryInput): Promise<Category>
  update(id: number, input: CategoryInput): Promise<Category>
}

/* ------------------------------------------------------------------ mock */

class MockCategoryService implements CategoryService {
  async list(query: ListQuery): Promise<Paginated<Category>> {
    await delay()
    return paginate(
      categories.filter((c) => matches(c.name, query.search) || matches(c.description, query.search)),
      query,
    )
  }

  async create(input: CategoryInput): Promise<Category> {
    await delay()
    if (categories.some((c) => c.name.toLowerCase() === input.name.trim().toLowerCase())) {
      throw new Error('Nama kategori sudah digunakan.')
    }
    const category: Category = {
      id: nextId('category'),
      name: input.name.trim(),
      description: input.description?.trim() || undefined,
    }
    categories.push(category)
    return { ...category }
  }

  async update(id: number, input: CategoryInput): Promise<Category> {
    await delay()
    const category = categories.find((c) => c.id === id)
    if (!category) throw new Error('Kategori tidak ditemukan.')
    const dup = categories.find(
      (c) => c.id !== id && c.name.toLowerCase() === input.name.trim().toLowerCase(),
    )
    if (dup) throw new Error('Nama kategori sudah digunakan.')
    category.name = input.name.trim()
    category.description = input.description?.trim() || undefined
    return { ...category }
  }
}

/* ------------------------------------------------------------------ api */

class ApiCategoryService implements CategoryService {
  async list(query: ListQuery): Promise<Paginated<Category>> {
    const res = await apiRequest<{ items: Category[]; total: number; page: number; pageSize: number }>(
      '/api/categories',
      { params: { search: query.search, page: query.page, page_size: query.pageSize } },
    )
    return { items: res.items, total: res.total, page: res.page, pageSize: res.pageSize }
  }

  async create(input: CategoryInput): Promise<Category> {
    const res = await apiRequest<{ data: Category }>('/api/categories', {
      method: 'POST',
      body: { name: input.name, description: input.description },
    })
    return res.data
  }

  async update(id: number, input: CategoryInput): Promise<Category> {
    const res = await apiRequest<{ data: Category }>(`/api/categories/${id}`, {
      method: 'PUT',
      body: { name: input.name, description: input.description },
    })
    return res.data
  }
}

export function getCategoryService(): CategoryService {
  return env.useMock ? new MockCategoryService() : new ApiCategoryService()
}
