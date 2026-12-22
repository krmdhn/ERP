/**
 * Toolbar laporan: filter tanggal/produk/kategori + tombol export Excel dan CSV.
 */

import type { ReactNode } from 'react'
import { FileSpreadsheet } from 'lucide-react'
import { Button, Input, Select } from '@/components/ui'
import { useExportReport } from '@/hooks/useReports'
import { useCategories, useProducts } from '@/hooks/useMaster'
import type { ReportFilter } from '@/types'
import type { ReportName } from '@/services/reportService'

/**
 * Hitung date range berdasarkan preset periode.
 * Pakai tanggal lokal (bukan toISOString yang bisa geser zona).
 * N bulan = tanggal 1 pada (N-1) bulan lalu sampai hari ini.
 */
export function periodRange(months: number): { dateFrom: string; dateTo: string } {
  const today = new Date()
  const pad   = (n: number) => String(n).padStart(2, '0')
  const fmt   = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

  const from = new Date(today.getFullYear(), today.getMonth() - (months - 1), 1)
  return { dateFrom: fmt(from), dateTo: fmt(today) }
}

export function ReportToolbar({
  report,
  filter,
  onChange,
  partyOptions,
  partyLabel,
  partyValue,
  onPartyChange,
  partyInputMode = false,
  showPeriodButtons = false,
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
  /** Tampilkan tombol preset periode: 1 Bulan, 3 Bulan, 6 Bulan, 1 Tahun */
  showPeriodButtons?: boolean
  extra?: ReactNode
}) {
  const exportMutation   = useExportReport()
  const categoriesQuery  = useCategories({ pageSize: 50 })
  const productsQuery    = useProducts({ pageSize: 100 })

  const doExport = (format: 'xlsx' | 'csv') => {
    exportMutation.mutate({ report, format, filter })
  }

  return (
    <div className="mb-3">
      {/* Tombol preset periode */}
      {showPeriodButtons && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {([
            { label: '1 Bulan', months: 1 },
            { label: '3 Bulan', months: 3 },
            { label: '6 Bulan', months: 6 },
            { label: '1 Tahun', months: 12 },
          ] as const).map(({ label, months }) => {
            const range = periodRange(months)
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

        {/* product */}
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

        {/* category */}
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

        {/* party (supplier / customer) */}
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

        {/* export buttons */}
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
            CSV
          </Button>
        </div>
      </div>

      {extra}

      {exportMutation.isError ? (
        <p role="alert" className="mt-2 rounded-md bg-destructive-50 px-3 py-2 text-sm text-destructive-700">
          {exportMutation.error instanceof Error
            ? exportMutation.error.message
            : 'Export gagal.'}
        </p>
      ) : null}
    </div>
  )
}
