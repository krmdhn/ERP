/**
 * Role-to-permission mapping for frontend UX only
 * (menu/button visibility, route guards).
 *
 * NOT security — backend is authoritative.
 * Must match backend RolesAndPermissionsSeeder exactly.
 */

import type { Permission, Role } from '@/types'

const ADMIN_PERMISSIONS: Permission[] = [
  'dashboard.view',
  'products.view',
  'categories.view',
  'units.view',
  'inventory.view',
  'customers.view',
  'customers.manage',
  'sales.view',
  'sales.manage',
  'sales.invoice',
  'reports.view',
]

const SUPER_ADMIN_PERMISSIONS: Permission[] = [
  ...ADMIN_PERMISSIONS,
  'users.manage',
  'products.manage',
  'categories.manage',
  'units.manage',
  'suppliers.view',
  'suppliers.manage',
  'inventory.adjust.request',
  'inventory.adjust.approve',
  'purchases.view',
  'purchases.manage',
  'integrations.manage',
  'finance.view',
]

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: SUPER_ADMIN_PERMISSIONS,
  admin:       ADMIN_PERMISSIONS,
}

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin',
  admin:       'Admin',
}

/** Permissions granted to a role. Must match backend RolesAndPermissionsSeeder. */
export function permissionsForRole(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? []
}

/** Check a single permission for a role. */
export function roleHasPermission(role: Role, permission: Permission): boolean {
  return permissionsForRole(role).includes(permission)
}
