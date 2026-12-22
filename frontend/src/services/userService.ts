/** userService — mock + real API adapter. */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { appUsers } from '@/mocks/db'
import { permissionsForRole } from '@/config/permissions'
import { delay, matches, paginate } from '@/mocks/helpers'
import type { ListQuery, Paginated, User } from '@/types'

export interface CreateUserInput {
  name: string
  email: string
  password: string
}

export interface ChangePasswordInput {
  current_password: string
  password: string
  password_confirmation: string
}

export interface UserService {
  list(query: ListQuery): Promise<Paginated<User>>
  create(input: CreateUserInput): Promise<User>
  resetPassword(id: number, password: string): Promise<User>
  updateStatus(id: number, status: 'active' | 'inactive'): Promise<User>
  changePassword(input: ChangePasswordInput): Promise<void>
}

// ── Mock ──────────────────────────────────────────────────────────────────────

class MockUserService implements UserService {
  async list(query: ListQuery): Promise<Paginated<User>> {
    await delay()
    return paginate(
      appUsers.filter((u) => matches(u.name, query.search) || matches(u.email, query.search)),
      query,
    )
  }

  async create(input: CreateUserInput): Promise<User> {
    await delay()
    const exists = appUsers.find((u) => u.email === input.email)
    if (exists) throw new Error('Email sudah digunakan.')
    const user: User = {
      id: appUsers.length + 1,
      name: input.name,
      email: input.email,
      role: 'admin',
      permissions: permissionsForRole('admin'),
      status: 'active',
    }
    appUsers.push(user)
    return { ...user }
  }

  async resetPassword(id: number, _password: string): Promise<User> {
    await delay()
    const user = appUsers.find((u) => u.id === id)
    if (!user) throw new Error('Pengguna tidak ditemukan.')
    if (user.role === 'super_admin') throw new Error('Akun super_admin tidak dapat diubah.')
    return { ...user }
  }

  async updateStatus(id: number, status: 'active' | 'inactive'): Promise<User> {
    await delay()
    const user = appUsers.find((u) => u.id === id)
    if (!user) throw new Error('Pengguna tidak ditemukan.')
    if (user.role === 'super_admin') throw new Error('Akun super_admin tidak dapat diubah.')
    user.status = status
    return { ...user }
  }

  async changePassword(_input: ChangePasswordInput): Promise<void> {
    await delay()
    // Mock: always succeeds (password not stored in plaintext in mock)
  }
}

// ── Real API ──────────────────────────────────────────────────────────────────

class ApiUserService implements UserService {
  async list(query: ListQuery): Promise<Paginated<User>> {
    const res = await apiRequest<{ items: User[]; total: number; page: number; pageSize: number }>(
      '/api/users',
      { params: { search: query.search, page: query.page, page_size: query.pageSize } },
    )
    return { items: res.items, total: res.total, page: res.page, pageSize: res.pageSize }
  }

  async create(input: CreateUserInput): Promise<User> {
    const res = await apiRequest<{ data: User }>('/api/users', {
      method: 'POST',
      body: input,
    })
    return res.data
  }

  async resetPassword(id: number, password: string): Promise<User> {
    const res = await apiRequest<{ data: User }>(`/api/users/${id}/password`, {
      method: 'PATCH',
      body: { password },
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

  async changePassword(input: ChangePasswordInput): Promise<void> {
    await apiRequest<{ message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: input,
    })
  }
}

export function getUserService(): UserService {
  return env.useMock ? new MockUserService() : new ApiUserService()
}
