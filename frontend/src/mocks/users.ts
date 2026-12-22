/**
 * Deterministic, clearly fictional DEMO MODE data (PRD section 9.2).
 *
 * - No random values.
 * - Only consumed by mock service adapter (VITE_USE_MOCK enabled).
 * - Never claims production persistence.
 */

import { permissionsForRole } from '@/config/permissions'
import type { Role, User } from '@/types'

/** Deterministic demo credentials — one per role, for development only. */
const MOCK_USERS: Array<User & { password: string }> = [
  {
    id: 1,
    name: 'Rina Super',
    email: 'superadmin@demo.example',
    role: 'super_admin',
    permissions: permissionsForRole('super_admin'),
    status: 'active',
    password: 'demo1234',
  },
  {
    id: 2,
    name: 'Budi Admin',
    email: 'admin@demo.example',
    role: 'admin',
    permissions: permissionsForRole('admin'),
    status: 'active',
    password: 'demo1234',
  },
]

/** Public, credential-free listing for docs/UI (no passwords exposed). */
export const DEMO_ACCOUNTS: Array<{ role: Role; email: string; name: string }> =
  MOCK_USERS.map(({ role, email, name }) => ({ role, email, name }))

/** Mock lookup used by the mock auth adapter. */
export function findMockUser(email: string, password: string): User | null {
  const normalized = email.trim().toLowerCase()
  const match = MOCK_USERS.find(
    (u) => u.email === normalized && u.password === password,
  )
  if (!match) return null
  const { password: _pw, ...user } = match
  return user
}

/** Mutable copy for mock in-memory mutations. */
export const appUsers: User[] = MOCK_USERS.map(({ password: _pw, ...u }) => ({ ...u }))
