/** userService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { appUsers } from '@/mocks/db'
import { permissionsForRole } from '@/config/permissions'
import { delay, matches, paginate } from '@/mocks/helpers'
import type { ListQuery, Paginated, Role, User } from '@/types'

export interface UserService {
  list(query: ListQuery): Promise<Paginated<User>>
  updateRole(id: number, role: Role): Promise<User>
  updateStatus(id: number, status: 'active' | 'inactive'): Promise<User>
}

class MockUserService implements UserService {
  async list(query: ListQuery): Promise<Paginated<User>> {
    await delay()
    return paginate(
      appUsers.filter((u) => matches(u.name, query.search) || matches(u.email, query.search)),
      query,
    )
  }

  async updateRole(id: number, role: Role): Promise<User> {
    await delay()
    const user = appUsers.find((u) => u.id === id)
    if (!user) throw new Error('Pengguna tidak ditemukan.')
    user.role = role
    user.permissions = permissionsForRole(role)
    return { ...user }
  }

  async updateStatus(id: number, status: 'active' | 'inactive'): Promise<User> {
    await delay()
    const user = appUsers.find((u) => u.id === id)
    if (!user) throw new Error('Pengguna tidak ditemukan.')
    user.status = status
    return { ...user }
  }
}

class ApiUserService implements UserService {
  async list(query: ListQuery): Promise<Paginated<User>> {
    const res = await apiRequest<{ items: User[]; total: number; page: number; pageSize: number }>(
      '/api/users',
      { params: { search: query.search, page: query.page, page_size: query.pageSize } },
    )
    return { items: res.items, total: res.total, page: res.page, pageSize: res.pageSize }
  }

  async updateRole(id: number, role: Role): Promise<User> {
    const res = await apiRequest<{ data: User }>(`/api/users/${id}/role`, {
      method: 'PATCH',
      body: { role },
    })
    return res.data
  }

  async updateStatus(id: number, status: 'active' | 'inactive'): Promise<User> {
    const res = await apiRequest<{ data: User }>(`/api/users/${id}/status`, {
      method: 'PATCH',
      body: { status },
    })
    return res.data
  }
}

export function getUserService(): UserService {
  return env.useMock ? new MockUserService() : new ApiUserService()
}
