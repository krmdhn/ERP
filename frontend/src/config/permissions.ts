/**
 * Role-to-permission mapping used for the FRONTEND experience only
 * (PRD section 4.6): menu visibility, button visibility and route guards.
 *
 * NOT security — backend is authoritative. Must match backend seeder exactly.
 * Updated: 2026-12-09 — added categories.view, units.view (task §4).
 */

import type { Permission, Role } from '@/types'

const ALL: Permission[] = [
  'dashboard.view',
  'users.manage',
  'roles.manage',
  'products.manage',
  'products.view',
  'categories.view',
  'categories.manage',
  'units.view',
  'units.manage',
  'suppliers.manage',
  'suppliers.view',
  'customers.manage',
  'customers.view',
  'inventory.view',
  'inventory.adjust.request',
  'inventory.adjust.approve',
  'purchases.manage',
  'purchases.view',
  'sales.manage',
  'sales.view',
  'sales.invoice',
  'reports.view',
  'integrations.manage',
]

const MANAGEMENT_READ_ONLY: Permission[] = [
  'dashboard.view',
  'products.view',
  'categories.view',
  'units.view',
  'inventory.view',
  'purchases.view',
  'sales.view',
  'reports.view',
]

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: ALL,

  admin_gudang: [
    'dashboard.view',
    'products.manage', 'products.view',
    'categories.view', 'categories.manage',
    'units.view',      'units.manage',
    'suppliers.manage', 'suppliers.view',
    'customers.view',
    'inventory.view', 'inventory.adjust.approve',
    'purchases.manage', 'purchases.view',
    'reports.view',
  ],

  staff_gudang: [
    'dashboard.view',
    'products.view',
    'categories.view',
    'units.view',
    'suppliers.view',
    'inventory.view', 'inventory.adjust.request',
    'purchases.view',
  ],

  staff_penjualan: [
    'dashboard.view',
    'products.view',
    'categories.view',
    'units.view',
    'inventory.view',
    'customers.view', 'customers.manage',
    'sales.manage', 'sales.view', 'sales.invoice',
  ],

  management: MANAGEMENT_READ_ONLY,
}

export const ROLE_LABELS: Record<Role, string> = {
  super_admin: 'Super Admin',
  admin_gudang: 'Admin Gudang',
  staff_gudang: 'Staff Gudang',
  staff_penjualan: 'Staff Penjualan',
  management: 'Management',
}

/** Permissions granted to a role. Must match backend RolesAndPermissionsSeeder. */
export function permissionsForRole(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? []
}

/** Check a single permission for a role. */
export function roleHasPermission(role: Role, permission: Permission): boolean {
  return permissionsForRole(role).includes(permission)
}
