/**
 * Sidebar menu definition — flat list, permission-aware.
 * Stok (kartu stok + koreksi) hidup sebagai tab di dalam /inventory/stock.
 */

import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  FileText,
  LayoutDashboard,
  Package,
  PackagePlus,
  ShoppingBag,
  TrendingUp,
  UserCircle,
  Users,
  Warehouse,
} from 'lucide-react'
import type { Permission } from '@/types'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  permission: Permission
}

export interface NavGroup {
  label: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Menu Utama',
    items: [
      { label: 'Dashboard',     path: '/dashboard',         icon: LayoutDashboard, permission: 'dashboard.view' },
      { label: 'Produk',        path: '/master/products',   icon: Package,          permission: 'products.view' },
      { label: 'Barang Masuk',    path: '/inventory/stock-in',  icon: PackagePlus,  permission: 'inventory.adjust.approve' },
      { label: 'Pindah ke Pasar', path: '/inventory/market',    icon: ShoppingBag,  permission: 'inventory.adjust.approve' },
      { label: 'Stok',          path: '/inventory/stock',   icon: Warehouse,        permission: 'inventory.view' },
      { label: 'Penjualan',     path: '/sales',             icon: FileText,         permission: 'sales.view' },
      { label: 'Laporan',       path: '/reports/stock',     icon: BarChart3,   permission: 'reports.view' },
      { label: 'Laba Rugi',    path: '/reports/profit',    icon: TrendingUp,  permission: 'finance.view' },
      { label: 'Pengguna',      path: '/settings/users',    icon: Users,            permission: 'users.manage' },
      { label: 'Profil',        path: '/settings/profile',  icon: UserCircle,       permission: 'dashboard.view' },
    ],
  },
]
