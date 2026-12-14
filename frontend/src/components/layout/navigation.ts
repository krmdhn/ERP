/**
 * Sidebar menu definition (PRD section 5.1), permission-aware.
 * - Kategori / Satuan / Supplier / Pelanggan dikelola di dalam halaman Produk.
 * - Menu Integrasi Google Sheets dihapus dari sidebar.
 */

import type { LucideIcon } from 'lucide-react'
import {
  BarChart3,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Package,
  ShoppingCart,
  TrendingDown,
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
    label: 'Utama',
    items: [
      {
        label: 'Dashboard',
        path: '/dashboard',
        icon: LayoutDashboard,
        permission: 'dashboard.view',
      },
    ],
  },
  {
    label: 'Master Data',
    items: [
      { label: 'Produk', path: '/master/products', icon: Package, permission: 'products.view' },
    ],
  },
  {
    label: 'Inventory',
    items: [
      { label: 'Stok Barang', path: '/inventory/stock', icon: Warehouse, permission: 'inventory.view' },
      { label: 'Kartu Stok', path: '/inventory/movements', icon: ClipboardList, permission: 'inventory.view' },
      { label: 'Penyesuaian Stok', path: '/inventory/adjustments', icon: TrendingDown, permission: 'inventory.view' },
    ],
  },
  {
    label: 'Pembelian',
    items: [
      { label: 'Daftar Pembelian', path: '/purchases', icon: ShoppingCart, permission: 'purchases.view' },
      { label: 'Tambah Pembelian', path: '/purchases/new', icon: ClipboardList, permission: 'purchases.manage' },
    ],
  },
  {
    label: 'Penjualan',
    items: [
      { label: 'Daftar Penjualan', path: '/sales', icon: FileText, permission: 'sales.view' },
      { label: 'Tambah Penjualan', path: '/sales/new', icon: ClipboardList, permission: 'sales.manage' },
    ],
  },
  {
    label: 'Laporan',
    items: [
      { label: 'Laporan Stok', path: '/reports/stock', icon: BarChart3, permission: 'reports.view' },
      { label: 'Laporan Pembelian', path: '/reports/purchases', icon: BarChart3, permission: 'reports.view' },
      { label: 'Laporan Penjualan', path: '/reports/sales', icon: BarChart3, permission: 'reports.view' },
      { label: 'Nilai Persediaan', path: '/reports/valuation', icon: BarChart3, permission: 'reports.view' },
    ],
  },
  {
    label: 'Pengaturan',
    items: [
      { label: 'Profil', path: '/settings/profile', icon: UserCircle, permission: 'dashboard.view' },
      { label: 'Pengguna dan Role', path: '/settings/users', icon: Users, permission: 'users.manage' },
    ],
  },
]
