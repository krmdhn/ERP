/**
 * Top navigation bar: mobile menu toggle, low-stock notification bell,
 * user info, logout, and the visible DEMO MODE indicator when mock mode active.
 */

import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Bell, LogOut, Menu, Store, Warehouse } from 'lucide-react'
import { Badge, Button, Modal } from '@/components/ui'
import { formatNumberId } from '@/lib'
import { env, ROLE_LABELS } from '@/config'
import { useAuth } from '@/features'
import { useDashboardLowStock } from '@/hooks/useDashboard'

export function Topbar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const { session, logout, hasPermission } = useAuth()
  const navigate  = useNavigate()
  const { pathname } = useLocation()
  const user = session?.user
  const canSwitchModule = hasPermission('finance.view')
  const activeModule = pathname.startsWith('/pasar') ? 'pasar' : 'gudang'
  // Lonceng stok menipis hanya untuk finance.view (endpoint low-stock 403 untuk admin)
  const lowStockQuery = useDashboardLowStock(canSwitchModule)
  const [bellOpen, setBellOpen] = useState(false)

  const lowStock = lowStockQuery.data ?? []

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-neutral-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onOpenMobileNav}
        aria-label="Buka menu navigasi"
        className="flex h-9 w-9 items-center justify-center rounded-md text-neutral-600 hover:bg-neutral-100 lg:hidden"
      >
        <Menu aria-hidden="true" className="h-5 w-5" />
      </button>

      <div className="flex-1" />

      {/* Switch modul — hanya finance.view */}
      {canSwitchModule ? (
        <div
          role="group"
          aria-label="Pilih modul"
          className="mr-1 flex items-center rounded-full border border-neutral-200 bg-neutral-100 p-0.5"
        >
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            aria-label="Modul Gudang"
            aria-pressed={activeModule === 'gudang'}
            className={`ui-btn flex h-8 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium transition-colors ${
              activeModule === 'gudang'
                ? 'bg-white text-neutral-900 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-700'
            }`}
          >
            <Warehouse aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Gudang</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/pasar')}
            aria-label="Modul Pasar"
            aria-pressed={activeModule === 'pasar'}
            className={`ui-btn flex h-8 items-center gap-1.5 rounded-full px-2.5 text-sm font-medium transition-colors ${
              activeModule === 'pasar'
                ? 'bg-white text-neutral-900 shadow-sm'
                : 'text-neutral-500 hover:text-neutral-700'
            }`}
          >
            <Store aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Pasar</span>
          </button>
        </div>
      ) : null}

      {/* Low-stock notification bell */}
      <button
        type="button"
        onClick={() => setBellOpen(true)}
        aria-label={`Produk stok menipis: ${lowStock.length}`}
        className="relative flex h-9 w-9 items-center justify-center rounded-md text-neutral-600 hover:bg-neutral-100"
      >
        <Bell aria-hidden="true" className="h-5 w-5" />
        {lowStock.length > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive-600 px-1 text-[10px] font-bold leading-none text-white">
            {lowStock.length > 99 ? '99+' : lowStock.length}
          </span>
        ) : null}
      </button>

      {env.useMock ? (
        <span
          data-testid="demo-mode-indicator"
          className="hidden rounded-full border border-warning-300 bg-warning-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-warning-800 sm:inline-flex"
        >
          Demo Mode
        </span>
      ) : null}

      {user ? (
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-neutral-900">{user.name}</p>
            <p className="text-[11px] text-neutral-500">{ROLE_LABELS[user.role]}</p>
          </div>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700"
          >
            {user.name
              .split(' ')
              .map((part) => part[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </span>
          <Button
            variant="secondary"
            size="sm"
            icon={<LogOut aria-hidden="true" className="h-4 w-4" />}
            onClick={() => void logout()}
          >
            Keluar
          </Button>
        </div>
      ) : null}

      {/* Low-stock list modal */}
      <Modal
        open={bellOpen}
        onClose={() => setBellOpen(false)}
        title={`Produk Stok Menipis (${lowStock.length})`}
        size="sm"
        footer={
          <Button variant="secondary" onClick={() => setBellOpen(false)}>
            Tutup
          </Button>
        }
      >
        {lowStockQuery.isPending ? (
          <p className="text-sm text-neutral-500">Memuat…</p>
        ) : lowStockQuery.isError ? (
          <p role="alert" className="text-sm text-destructive-600">
            Gagal memuat data stok.
          </p>
        ) : lowStock.length === 0 ? (
          <p className="text-sm text-neutral-500">Tidak ada produk dengan stok menipis.</p>
        ) : (
          <ul className="divide-y divide-neutral-100">
            {lowStock.map((p) => (
              <li key={p.productId} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-neutral-900">{p.name}</p>
                  <p className="font-mono text-xs text-neutral-500">{p.sku}</p>
                </div>
                <div className="flex items-center gap-2 text-xs whitespace-nowrap">
                  <span className="text-neutral-600">
                    Sisa: <strong>{formatNumberId(p.availableStock)} {p.baseUnit}</strong>
                  </span>
                  <span className="text-neutral-400">
                    / min: {formatNumberId(p.minimumStock)}
                  </span>
                  <Badge variant="warning">Menipis</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </header>
  )
}
