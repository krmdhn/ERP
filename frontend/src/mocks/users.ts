/**
 * Deterministic, clearly fictional DEMO MODE data (PRD section 9.2).
 *
 * - No random values.
 * - Mock data stays separate from real API services.
 * - Never claims production persistence.
 * - This file is only consumed by the mock service adapter, which is
 *   active exclusively when VITE_USE_MOCK is explicitly enabled.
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
    name: 'Budi Gudang',
    email: 'admingudang@demo.example',
    role: 'admin_gudang',
    permissions: permissionsForRole('admin_gudang'),
    status: 'active',
    password: 'demo1234',
  },
  {
    id: 3,
    name: 'Sari Staff',
    email: 'staffgudang@demo.example',
    role: 'staff_gudang',
    permissions: permissionsForRole('staff_gudang'),
    status: 'active',
    password: 'demo1234',
  },
  {
    id: 4,
    name: 'Dodi Sales',
    email: 'staffpenjualan@demo.example',
    role: 'staff_penjualan',
    permissions: permissionsForRole('staff_penjualan'),
    status: 'active',
    password: 'demo1234',
  },
  {
    id: 5,
    name: 'Pak Manajer',
    email: 'management@demo.example',
    role: 'management',
    permissions: permissionsForRole('management'),
    status: 'active',
    password: 'demo1234',
  },
]

/** Public, credential-free listing for docs/UI (no passwords exposed). */
export const DEMO_ACCOUNTS: Array<{ role: Role; email: string; name: string }> =
  MOCK_USERS.map(({ role, email, name }) => ({ role, email, name }))

/** Mock lookup used by the mock auth adapter. */
export function findMockUser(
  email: string,
  password: string,
): User | null {
  const normalized = email.trim().toLowerCase()
  const match = MOCK_USERS.find(
    (u) => u.email === normalized && u.password === password,
  )
  if (!match) return null
  const { password: _pw, ...user } = match
  return user
}
