import { describe, expect, it } from 'vitest'
import { permissionsForRole, roleHasPermission, ROLE_LABELS } from '@/config/permissions'
import { findMockUser, DEMO_ACCOUNTS } from '@/mocks/users'

describe('permission matrix (mock, API PENDING)', () => {
  it('grants all permissions to super admin', () => {
    expect(roleHasPermission('super_admin', 'users.manage')).toBe(true)
    expect(roleHasPermission('super_admin', 'integrations.manage')).toBe(true)
  })

  it('gives management read-only access without manage permissions', () => {
    expect(roleHasPermission('management', 'reports.view')).toBe(true)
    expect(roleHasPermission('management', 'sales.manage')).toBe(false)
    expect(roleHasPermission('management', 'products.manage')).toBe(false)
  })

  it('lets staff request but not approve stock adjustments', () => {
    expect(roleHasPermission('staff_gudang', 'inventory.adjust.request')).toBe(true)
    expect(roleHasPermission('staff_gudang', 'inventory.adjust.approve')).toBe(false)
  })

  it('prevents sales staff from managing products or stock', () => {
    expect(roleHasPermission('staff_penjualan', 'products.manage')).toBe(false)
    expect(roleHasPermission('staff_penjualan', 'sales.manage')).toBe(true)
    expect(roleHasPermission('staff_penjualan', 'sales.invoice')).toBe(true)
  })

  it('has a label for every role', () => {
    for (const label of Object.values(ROLE_LABELS)) {
      expect(label.length).toBeGreaterThan(0)
    }
  })

  it('derives permissions deterministically', () => {
    expect(permissionsForRole('admin_gudang')).toEqual(permissionsForRole('admin_gudang'))
  })
})

describe('mock auth adapter', () => {
  it('finds a user with valid demo credentials', () => {
    const user = findMockUser('superadmin@demo.example', 'demo1234')
    expect(user).not.toBeNull()
    expect(user?.role).toBe('super_admin')
    // Password never leaks into the returned user object.
    expect(JSON.stringify(user)).not.toContain('demo1234')
  })

  it('rejects wrong credentials', () => {
    expect(findMockUser('superadmin@demo.example', 'wrong-password')).toBeNull()
    expect(findMockUser('nobody@demo.example', 'demo1234')).toBeNull()
  })

  it('normalizes the email address', () => {
    expect(findMockUser('  SUPERADMIN@demo.example ', 'demo1234')).not.toBeNull()
  })

  it('exposes one demo account per role with no passwords', () => {
    expect(DEMO_ACCOUNTS).toHaveLength(5)
    expect(JSON.stringify(DEMO_ACCOUNTS)).not.toContain('demo1234')
  })
})
