import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/layout'
import { DashboardPage } from '@/features/dashboard'
import {
  ChooseModulePage,
  LoginPage,
  RequireAuth,
  RequirePermission,
} from '@/features/auth'
import { ProductsPage } from '@/features/master'
import { BarangMasukPasarPage, InventoryPage, StockInPage, PindahPasarPage } from '@/features/inventory'
import { SalesDetailPage, SalesFormPage, SalesListPage } from '@/features/sales'
import {
  MovementsReportPage,
  ProfitReportPage,
  SalesReportPage,
  StockReportPage,
} from '@/features/reports'
import { ExpensesPage } from '@/features/finance'
import { ProfilePage, UsersPage } from '@/features/settings'
import type { Permission } from '@/types'

function guarded(permission: Permission, element: React.ReactNode) {
  return <RequirePermission permission={permission}>{element}</RequirePermission>
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* /pilih — hanya finance.view, luar AppShell */}
      <Route
        path="/pilih"
        element={
          <RequireAuth>
            {guarded('finance.view', <ChooseModulePage />)}
          </RequireAuth>
        }
      />

      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        {/* ── Gudang ─────────────────────────────────────────────────────── */}
        <Route path="/dashboard" element={guarded('dashboard.view', <DashboardPage />)} />

        <Route path="/master/products" element={guarded('products.view', <ProductsPage />)} />

        <Route path="/inventory/stock"    element={guarded('inventory.view',           <InventoryPage />)} />
        <Route path="/inventory/stock-in" element={guarded('inventory.adjust.approve', <StockInPage />)} />
        <Route path="/inventory/market"   element={guarded('inventory.adjust.approve', <PindahPasarPage />)} />

        <Route path="/sales"       element={guarded('sales.view',   <SalesListPage />)} />
        <Route path="/sales/new"   element={guarded('sales.manage', <SalesFormPage />)} />
        <Route path="/sales/:id"   element={guarded('sales.view',   <SalesDetailPage />)} />

        <Route path="/reports/stock"     element={guarded('reports.view', <StockReportPage />)} />
        <Route path="/reports/movements" element={guarded('reports.view', <MovementsReportPage />)} />
        <Route path="/reports/sales"     element={guarded('reports.view', <SalesReportPage />)} />
        <Route path="/reports/profit"    element={guarded('finance.view', <ProfitReportPage />)} />
        <Route path="/expenses"          element={guarded('finance.view', <ExpensesPage />)} />

        <Route path="/settings/profile" element={guarded('dashboard.view', <ProfilePage />)} />
        <Route path="/settings/users"   element={guarded('users.manage',   <UsersPage />)} />

        {/* ── Pasar ──────────────────────────────────────────────────────── */}
        <Route path="/pasar" element={guarded('dashboard.view', <DashboardPage location="pasar" />)} />

        <Route path="/pasar/produk" element={guarded('products.view', <ProductsPage location="pasar" />)} />

        <Route path="/pasar/barang-masuk" element={guarded('inventory.adjust.approve', <BarangMasukPasarPage />)} />

        <Route path="/pasar/penjualan"      element={guarded('sales.view',   <SalesListPage location="pasar" />)} />
        <Route path="/pasar/penjualan/baru" element={guarded('sales.manage', <SalesFormPage location="pasar" />)} />
        <Route path="/pasar/penjualan/:id"  element={guarded('sales.view',   <SalesDetailPage location="pasar" />)} />

        <Route path="/pasar/laporan-stok"       element={guarded('reports.view', <StockReportPage location="pasar" />)} />
        <Route path="/pasar/laporan-penjualan"  element={guarded('reports.view', <SalesReportPage location="pasar" />)} />

        {/* Redirect /dashboard/pasar → /pasar */}
        <Route path="/dashboard/pasar" element={<Navigate to="/pasar" replace />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
