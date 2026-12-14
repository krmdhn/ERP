/**
 * authService (PRD section 9.1).
 *
 * Two adapters:
 * - API adapter: Sanctum SPA cookie-based session.
 *   Calls GET /sanctum/csrf-cookie first (required by Sanctum),
 *   then POST /api/auth/login.
 * - Mock adapter: deterministic demo data, opt-in via VITE_USE_MOCK.
 *
 * Session: in-memory only. No token in localStorage (PRD section 10).
 */

import { apiRequest } from '@/api'
import { env } from '@/config'
import { findMockUser } from '@/mocks'
import type { AuthSession, LoginCredentials, Permission, Role, User } from '@/types'

export interface AuthService {
  login(credentials: LoginCredentials): Promise<AuthSession>
  logout(): Promise<void>
}

/** Shape returned by GET /api/auth/me and POST /api/auth/login */
interface ApiUserResponse {
  id: number
  name: string
  email: string
  role: Role
  permissions: Permission[]
  status: 'active' | 'inactive'
}

class ApiAuthService implements AuthService {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    // Sanctum SPA requires CSRF cookie before POST
    // Use relative path when apiBaseUrl is empty (Vite proxy mode)
    const csrfUrl = env.apiBaseUrl
      ? `${env.apiBaseUrl}/sanctum/csrf-cookie`
      : '/sanctum/csrf-cookie'
    await fetch(csrfUrl, { credentials: 'include' })

    const res = await apiRequest<{ data: ApiUserResponse }>('/api/auth/login', {
      method: 'POST',
      body: credentials,
    })

    return { user: this.mapUser(res.data) }
  }

  async logout(): Promise<void> {
    await apiRequest('/api/auth/logout', { method: 'POST' })
  }

  private mapUser(data: ApiUserResponse): User {
    return {
      id: data.id,
      name: data.name,
      email: data.email,
      role: data.role,
      permissions: data.permissions,
      status: data.status,
    }
  }
}

class MockAuthService implements AuthService {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    await new Promise((r) => setTimeout(r, 400))
    const user = findMockUser(credentials.email, credentials.password)
    if (!user) throw new Error('Email atau kata sandi salah.')
    if (user.status !== 'active') throw new Error('Akun tidak aktif. Hubungi administrator.')
    return { user }
  }

  async logout(): Promise<void> {
    // In-memory session discarded by AuthContext.
  }
}

export function getAuthService(): AuthService {
  return env.useMock ? new MockAuthService() : new ApiAuthService()
}
