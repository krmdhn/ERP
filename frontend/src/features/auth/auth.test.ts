import { describe, expect, it } from 'vitest'
import { permissionsForRole, roleHasPermission, ROLE_LABELS } from '@/config/permissions'
import { findMockUser, DEMO_ACCOUNTS } from '@/mocks/users'

describe('permission matrix', () => {
  it('grants all permissions to super_admin', () => {
    expect(roleHasPermission('super_admin', 'users.manage')).toBe(true)
    expect(roleHasPermission('super_admin', 'integrations.manage')).toBe(true)
    expect(roleHasPermission('super_admin', 'products.manage')).toBe(true)
    expect(roleHasPermission('super_admin', 'inventory.adjust.approve')).toBe(true)
    expect(roleHasPermission('super_admin', 'purchases.manage')).toBe(true)
  })

  it('gives admin sales + read access, no write to master/inventory', () => {
    expect(roleHasPermission('admin', 'dashboard.view')).toBe(true)
    expect(roleHasPermission('admin', 'sales.manage')).toBe(true)
    expect(roleHasPermission('admin', 'sales.invoice')).toBe(true)
    expect(roleHasPermission('admin', 'customers.manage')).toBe(true)
    expect(roleHasPermission('admin', 'reports.view')).toBe(true)
    expect(roleHasPermission('admin', 'products.view')).toBe(true)
    // admin cannot manage master data or inventory adjustments
    expect(roleHasPermission('admin', 'products.manage')).toBe(false)
    expect(roleHasPermission('admin', 'inventory.adjust.request')).toBe(false)
    expect(roleHasPermission('admin', 'inventory.adjust.approve')).toBe(false)
    expect(roleHasPermission('admin', 'purchases.manage')).toBe(false)
    expect(roleHasPermission('admin', 'users.manage')).toBe(false)
  })

  it('has a label for every role', () => {
    for (const label of Object.values(ROLE_LABELS)) {
      expect(label.length).toBeGreaterThan(0)
    }
  })

  it('derives permissions deterministically', () => {
    expect(permissionsForRole('admin')).toEqual(permissionsForRole('admin'))
    expect(permissionsForRole('super_admin')).toEqual(permissionsForRole('super_admin'))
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

  it('finds admin demo user', () => {
    const user = findMockUser('admin@demo.example', 'demo1234')
    expect(user).not.toBeNull()
    expect(user?.role).toBe('admin')
  })

  it('rejects wrong credentials', () => {
    expect(findMockUser('superadmin@demo.example', 'wrong-password')).toBeNull()
    expect(findMockUser('nobody@demo.example', 'demo1234')).toBeNull()
  })

  it('normalizes the email address', () => {
    expect(findMockUser('  SUPERADMIN@demo.example ', 'demo1234')).not.toBeNull()
  })

  it('exposes one demo account per role with no passwords', () => {
    expect(DEMO_ACCOUNTS).toHaveLength(2)
    expect(JSON.stringify(DEMO_ACCOUNTS)).not.toContain('demo1234')
  })
})
