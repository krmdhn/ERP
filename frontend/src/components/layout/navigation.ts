import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  FileText,
  LayoutDashboard,
  Package,
  PackagePlus,
  ShoppingBag,
  Store,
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

// ── Gudang ────────────────────────────────────────────────────────────────────
export const GUDANG_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Gudang',
    items: [
      { label: 'Dashboard',       path: '/dashboard',          icon: LayoutDashboard, permission: 'dashboard.view' },
      { label: 'Produk',          path: '/master/products',    icon: Package,         permission: 'products.view' },
      { label: 'Barang Masuk',    path: '/inventory/stock-in', icon: PackagePlus,     permission: 'inventory.adjust.approve' },
      { label: 'Pindah ke Pasar', path: '/inventory/market',   icon: ShoppingBag,     permission: 'inventory.adjust.approve' },
      { label: 'Stok',            path: '/inventory/stock',    icon: Warehouse,       permission: 'inventory.view' },
      { label: 'Penjualan',       path: '/sales',              icon: FileText,        permission: 'sales.view' },
      { label: 'Laporan',         path: '/reports/stock',      icon: BarChart3,       permission: 'reports.view' },
    ],
  },
  {
    label: 'Akun',
    items: [
      { label: 'Pengguna', path: '/settings/users',   icon: Users,       permission: 'users.manage' },
      { label: 'Profil',   path: '/settings/profile', icon: UserCircle,  permission: 'dashboard.view' },
    ],
  },
]

// ── Pasar ─────────────────────────────────────────────────────────────────────
export const PASAR_NAV_GROUPS: NavGroup[] = [
  {
    label: 'Pasar',
    items: [
      { label: 'Dashboard',         path: '/pasar',                 icon: Store,          permission: 'dashboard.view' },
      { label: 'Produk',            path: '/pasar/produk',          icon: Package,        permission: 'products.view' },
      { label: 'Barang Masuk',      path: '/pasar/barang-masuk',    icon: PackagePlus,    permission: 'inventory.adjust.approve' },
      { label: 'Penjualan',         path: '/pasar/penjualan',       icon: FileText,       permission: 'sales.view' },
      { label: 'Laporan Stok',      path: '/pasar/laporan-stok',    icon: Warehouse,      permission: 'reports.view' },
      { label: 'Laporan Penjualan', path: '/pasar/laporan-penjualan', icon: BarChart3,    permission: 'reports.view' },
    ],
  },
  {
    label: 'Akun',
    items: [
      { label: 'Pengguna', path: '/settings/users',   icon: Users,      permission: 'users.manage' },
      { label: 'Profil',   path: '/settings/profile', icon: UserCircle, permission: 'dashboard.view' },
    ],
  },
]

// Legacy export — beberapa file lain mungkin masih import NAV_GROUPS
export const NAV_GROUPS = GUDANG_NAV_GROUPS
