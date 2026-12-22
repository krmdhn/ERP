/**
 * Route definitions: /login publik, sisanya diautentikasi + diguard permission.
 * - Kategori/Satuan/Supplier/Pelanggan: sub-tab di /master/products.
 * - Pembelian dan integrasi Google Sheets dihapus; export laporan
 *   tersedia langsung sebagai file Excel/CSV dari toolbar laporan.
 */

import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout'
import { DashboardPage } from '@/features/dashboard'
import { LoginPage, RequireAuth, RequirePermission } from '@/features/auth'
import { ProductsPage } from '@/features/master'
import { InventoryPage, StockInPage, PindahPasarPage } from '@/features/inventory'
import { SalesDetailPage, SalesFormPage, SalesListPage } from '@/features/sales'
import {
  MovementsReportPage,
  ProfitReportPage,
  SalesReportPage,
  StockReportPage,
} from '@/features/reports'
import { ProfilePage, UsersPage } from '@/features/settings'
import type { Permission } from '@/types'

function guarded(permission: Permission, element: React.ReactNode) {
  return <RequirePermission permission={permission}>{element}</RequirePermission>
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={guarded('dashboard.view', <DashboardPage />)} />

        {/* Master Data — semua sub-entitas ada di tab dalam halaman ini */}
        <Route path="/master/products" element={guarded('products.view', <ProductsPage />)} />

        {/* Inventory */}
        <Route path="/inventory/stock" element={guarded('inventory.view', <InventoryPage />)} />
        <Route path="/inventory/stock-in" element={guarded('inventory.adjust.approve', <StockInPage />)} />
        <Route path="/inventory/market" element={guarded('inventory.adjust.approve', <PindahPasarPage />)} />

        {/* Penjualan */}
        <Route path="/sales" element={guarded('sales.view', <SalesListPage />)} />
        <Route path="/sales/new" element={guarded('sales.manage', <SalesFormPage />)} />
        <Route path="/sales/:id" element={guarded('sales.view', <SalesDetailPage />)} />

        {/* Laporan */}
        <Route path="/reports/stock"      element={guarded('reports.view',  <StockReportPage />)} />
        <Route path="/reports/movements"  element={guarded('reports.view',  <MovementsReportPage />)} />
        <Route path="/reports/sales"      element={guarded('reports.view',  <SalesReportPage />)} />
        <Route path="/reports/profit"     element={guarded('finance.view',  <ProfitReportPage />)} />

        {/* Pengaturan */}
        <Route path="/settings/profile" element={guarded('dashboard.view', <ProfilePage />)} />
        <Route path="/settings/users" element={guarded('users.manage', <UsersPage />)} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
