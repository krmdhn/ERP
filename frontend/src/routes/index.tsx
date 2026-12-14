/**
 * Route definitions (PRD section 5.2): /login publik, sisanya
 * diautentikasi + diguard permission.
 * - Kategori/Satuan/Supplier/Pelanggan: sub-tab di /master/products.
 * - /integrations/google-sheets: dihapus dari sidebar dan routes publik;
 *   export ke Sheets tersedia di toolbar laporan.
 */

import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout'
import { DashboardPage } from '@/features/dashboard'
import { LoginPage, RequireAuth, RequirePermission } from '@/features/auth'
import { ProductsPage } from '@/features/master'
import { AdjustmentsPage, MovementsPage, StockPage } from '@/features/inventory'
import { PurchaseDetailPage, PurchaseFormPage, PurchaseListPage } from '@/features/purchases'
import { SalesDetailPage, SalesFormPage, SalesListPage } from '@/features/sales'
import {
  PurchaseReportPage,
  SalesReportPage,
  StockReportPage,
  ValuationReportPage,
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
        <Route path="/inventory/stock" element={guarded('inventory.view', <StockPage />)} />
        <Route path="/inventory/movements" element={guarded('inventory.view', <MovementsPage />)} />
        <Route path="/inventory/adjustments" element={guarded('inventory.view', <AdjustmentsPage />)} />

        {/* Pembelian */}
        <Route path="/purchases" element={guarded('purchases.view', <PurchaseListPage />)} />
        <Route path="/purchases/new" element={guarded('purchases.manage', <PurchaseFormPage />)} />
        <Route path="/purchases/:id" element={guarded('purchases.view', <PurchaseDetailPage />)} />

        {/* Penjualan */}
        <Route path="/sales" element={guarded('sales.view', <SalesListPage />)} />
        <Route path="/sales/new" element={guarded('sales.manage', <SalesFormPage />)} />
        <Route path="/sales/:id" element={guarded('sales.view', <SalesDetailPage />)} />

        {/* Laporan */}
        <Route path="/reports/stock" element={guarded('reports.view', <StockReportPage />)} />
        <Route path="/reports/purchases" element={guarded('reports.view', <PurchaseReportPage />)} />
        <Route path="/reports/sales" element={guarded('reports.view', <SalesReportPage />)} />
        <Route path="/reports/valuation" element={guarded('reports.view', <ValuationReportPage />)} />

        {/* Pengaturan */}
        <Route path="/settings/profile" element={guarded('dashboard.view', <ProfilePage />)} />
        <Route path="/settings/users" element={guarded('users.manage', <UsersPage />)} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
