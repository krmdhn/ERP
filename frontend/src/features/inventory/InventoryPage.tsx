/**
 * Halaman Stok: dua tab — Kartu Stok (riwayat mutasi) dan Koreksi.
 * Tab Koreksi hanya tampil untuk pengguna dengan permission
 * inventory.adjust.approve (super_admin).
 */

import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/shared'
import { useAuth } from '@/features'
import { AdjustmentsPage } from './AdjustmentsPage'
import { MovementsPage } from './MovementsPage'

type Tab = 'movements' | 'adjustments'

const TABS: Array<{ key: Tab; label: string; permission?: 'inventory.adjust.approve' }> = [
  { key: 'movements', label: 'Kartu Stok' },
  { key: 'adjustments', label: 'Koreksi', permission: 'inventory.adjust.approve' },
]

export function InventoryPage() {
  const { hasPermission } = useAuth()
  const [params, setParams] = useSearchParams()

  const canAdjust = hasPermission('inventory.adjust.approve')

  const requested = (params.get('tab') ?? 'movements') as Tab
  const active: Tab =
    requested === 'adjustments' && !canAdjust
      ? 'movements'
      : requested
  const setTab = (tab: Tab) => {
    const next = new URLSearchParams(params)
    next.set('tab', tab)
    setParams(next, { replace: true })
  }

  return (
    <div>
      <PageHeader
        title="Stok"
        description="Saldo stok, riwayat mutasi barang, dan koreksi stok dalam satu tempat."
      />

      {/* Tab bar */}
      <div className="mb-4 flex flex-wrap gap-1 rounded-lg border border-neutral-200 bg-neutral-50 p-1">
        {TABS.map((t) => {
          if (t.permission && !canAdjust) return null
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                active === t.key
                  ? 'bg-white text-primary-700 shadow-sm'
                  : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              {t.label}
            </button>
          )
        })}
      </div>

      {active === 'movements' ? <MovementsPage embedded /> : null}
      {active === 'adjustments' ? <AdjustmentsPage embedded /> : null}
    </div>
  )
}
