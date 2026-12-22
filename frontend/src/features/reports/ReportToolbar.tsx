/**
 * Toolbar laporan: tab navigasi Stok|Mutasi|Penjualan, filter tanggal, export.
 */

import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { FileSpreadsheet } from 'lucide-react'
import { Button, Input, Select } from '@/components/ui'
import { useExportReport } from '@/hooks/useReports'
import { useCategories, useProducts } from '@/hooks/useMaster'
import { useAuth } from '@/features'
import { periodRange } from './periodRange'
import type { ReportFilter } from '@/types'
import type { ReportName } from '@/services/reportService'

const BASE_TABS: Array<{ label: string; path: string; financeOnly?: boolean }> = [
  { label: 'Stok',               path: '/reports/stock' },
  { label: 'Mutasi',             path: '/reports/movements' },
  { label: 'Penjualan',          path: '/reports/sales' },
  { label: 'Laba Rugi',          path: '/reports/profit',    financeOnly: true },
  { label: 'Biaya Operasional',  path: '/expenses',          financeOnly: true },
]

export function ReportToolbar({
  report,
  filter,
  onChange,
  partyOptions,
  partyLabel,
  partyValue,
  onPartyChange,
  partyInputMode    = false,
  showPeriodButtons = false,
  locationFilter    = false,
  hideProductCategory = false,
  hideExport        = false,
  hideTabs          = false,
  extra,
}: {
  report: ReportName
  filter: ReportFilter
  onChange: (patch: Partial<ReportFilter>) => void
  partyOptions?: Array<{ value: string; label: string }>
  partyLabel?: string
  partyValue?: string
  onPartyChange?: (value: string) => void
  partyInputMode?: boolean
  showPeriodButtons?: boolean
  locationFilter?: boolean
  hideProductCategory?: boolean
  hideExport?: boolean
  hideTabs?: boolean
  extra?: ReactNode
}) {
  const { pathname }    = useLocation()
  const { hasPermission } = useAuth()
  const exportMutation  = useExportReport()
  const categoriesQuery = useCategories({ pageSize: 50 })
  const productsQuery   = useProducts({ pageSize: 100 })

  const canFinance = hasPermission('finance.view')
  const tabs = BASE_TABS.filter((t) => !t.financeOnly || canFinance)

  const doExport = (format: 'xlsx' | 'csv') =>
    exportMutation.mutate({ report, format, filter })

  return (
    <div className="mb-3 flex flex-col gap-2">

      {/* ── Tab navigasi ── */}
      {!hideTabs && (
        <div className="flex flex-wrap gap-0.5 rounded-lg border border-neutral-200 bg-neutral-100 p-1 w-fit">
          {tabs.map((tab) => {
            const active = pathname === tab.path
            return (
              <Link
                key={tab.path}
                to={tab.path}
                className={`ui-btn rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-white text-neutral-900 shadow-sm'
                    : 'text-neutral-500 hover:text-neutral-700'
                }`}
              >
                {tab.label}
              </Link>
            )
          })}
        </div>
      )}

      {/* ── Preset periode ── */}
      {showPeriodButtons && (
        <div className="flex flex-wrap gap-1.5">
          {([
            { label: '1 Bulan', months: 1 },
            { label: '3 Bulan', months: 3 },
            { label: '6 Bulan', months: 6 },
            { label: '1 Tahun', months: 12 },
          ] as const).map(({ label, months }) => {
            const range  = periodRange(months)
            const active = filter.dateFrom === range.dateFrom && filter.dateTo === range.dateTo
            return (
              <button
                key={months}
                type="button"
                onClick={() => onChange(range)}
                className={`rounded-md border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? 'border-primary-600 bg-primary-600 text-white'
                    : 'border-neutral-300 bg-white text-neutral-600 hover:border-primary-400 hover:text-primary-600'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      )}

      {/* ── Filter baris ── */}
      <div className="flex flex-wrap gap-3">

        {/* date range */}
        <div className="w-40">
          <Input label="Dari" type="date"
            value={filter.dateFrom ?? ''}
            onChange={(e) => onChange({ dateFrom: e.target.value || undefined })}
          />
        </div>
        <div className="w-40">
          <Input label="Sampai" type="date"
            value={filter.dateTo ?? ''}
            onChange={(e) => onChange({ dateTo: e.target.value || undefined })}
          />
        </div>

        {/* produk + kategori — sembunyikan untuk profit */}
        {!hideProductCategory && (
          <>
            <div className="w-56">
              <Select label="Produk"
                value={filter.productId ? String(filter.productId) : ''}
                onChange={(e) => onChange({ productId: e.target.value === '' ? undefined : Number(e.target.value) })}
                options={[
                  { value: '', label: 'Semua' },
                  ...(productsQuery.data?.items ?? []).map((p) => ({ value: String(p.id), label: `${p.sku} — ${p.name}` })),
                ]}
              />
            </div>
            <div className="w-48">
              <Select label="Kategori"
                value={filter.categoryId ? String(filter.categoryId) : ''}
                onChange={(e) => onChange({ categoryId: e.target.value === '' ? undefined : Number(e.target.value) })}
                options={[
                  { value: '', label: 'Semua' },
                  ...(categoriesQuery.data?.items ?? []).map((c) => ({ value: String(c.id), label: c.name })),
                ]}
              />
            </div>
          </>
        )}

        {/* party */}
        {partyLabel ? (
          <div className="w-48">
            {partyInputMode ? (
              <Input
                label={partyLabel}
                value={partyValue ?? ''}
                placeholder="Semua pelanggan"
                onChange={(e) => onPartyChange?.(e.target.value)}
              />
            ) : partyOptions ? (
              <Select label={partyLabel}
                value={partyValue ?? ''}
                onChange={(e) => onPartyChange?.(e.target.value)}
                options={[{ value: '', label: 'Semua' }, ...partyOptions]}
              />
            ) : null}
          </div>
        ) : null}

        {/* location */}
        {locationFilter ? (
          <div className="w-40">
            <Select
              label="Lokasi"
              value={filter.location ?? ''}
              onChange={(e) =>
                onChange({ location: e.target.value === '' ? undefined : (e.target.value as 'gudang' | 'pasar') })
              }
              options={[
                { value: '',       label: 'Semua' },
                { value: 'gudang', label: 'Gudang' },
                { value: 'pasar',  label: 'Pasar' },
              ]}
            />
          </div>
        ) : null}

        {/* export */}
        {!hideExport && (
        <div className="ml-auto flex items-end gap-2">
          <Button
            variant="secondary"
            icon={<FileSpreadsheet aria-hidden="true" className="h-4 w-4" />}
            onClick={() => doExport('xlsx')}
            loading={exportMutation.isPending}
          >
            Excel (.xlsx)
          </Button>
          <Button
            variant="secondary"
            onClick={() => doExport('csv')}
            loading={exportMutation.isPending}
          >
            Spreadsheet (.csv)
          </Button>
        </div>
        )}
      </div>

      {extra}

      {exportMutation.isError ? (
        <p role="alert" className="mt-2 rounded-md bg-destructive-50 px-3 py-2 text-sm text-destructive-700">
          {exportMutation.error instanceof Error ? exportMutation.error.message : 'Export gagal.'}
        </p>
      ) : null}
    </div>
  )
}
