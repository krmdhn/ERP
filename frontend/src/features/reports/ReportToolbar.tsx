/**
 * Toolbar laporan: filter + tombol export.
 * Export tersedia sebagai Excel (.xlsx) atau Google Sheets.
 * Google Sheets: sinkronisasi melalui backend (melempar error jika belum dikonfigurasi).
 */

import { useState, type ReactNode } from 'react'
import { FileSpreadsheet, Sheet } from 'lucide-react'
import { Button, Input, Select } from '@/components/ui'
import { useExportReport } from '@/hooks/useReports'
import { useSyncNow } from '@/hooks/useIntegration'
import { useCategories, useProducts } from '@/hooks/useMaster'
import type { ReportFilter } from '@/types'

type ExportTarget = 'excel' | 'sheets'

export function ReportToolbar({
  filter,
  onChange,
  partyOptions,
  partyLabel,
  partyValue,
  onPartyChange,
  extra,
  report,
}: {
  filter: ReportFilter
  onChange: (patch: Partial<ReportFilter>) => void
  partyOptions?: Array<{ value: string; label: string }>
  partyLabel?: string
  partyValue?: string
  onPartyChange?: (value: string) => void
  extra?: ReactNode
  report: 'stock' | 'purchases' | 'sales'
}) {
  const exportMutation = useExportReport()
  const syncMutation = useSyncNow()
  const categoriesQuery = useCategories({ pageSize: 50 })
  const productsQuery = useProducts({ pageSize: 100 })

  const [exportTarget, setExportTarget] = useState<ExportTarget>('excel')
  const [exportError, setExportError] = useState<string | null>(null)
  const [exportSuccess, setExportSuccess] = useState<string | null>(null)

  const doExport = () => {
    setExportError(null)
    setExportSuccess(null)

    if (exportTarget === 'excel') {
      exportMutation.mutate(
        { report, filter },
        {
          onSuccess: () => setExportSuccess('File Excel berhasil diunduh.'),
          onError: (e) =>
            setExportError(
              e instanceof Error
                ? `Export Excel gagal: ${e.message}`
                : 'Export Excel gagal. Coba beberapa saat lagi.',
            ),
        },
      )
    } else {
      syncMutation.mutate(
        report === 'stock' ? 'inventory' : report,
        {
          onSuccess: () =>
            setExportSuccess('Sinkronisasi ke Google Sheets berhasil dimulai.'),
          onError: (e) =>
            setExportError(
              e instanceof Error
                ? `Sinkronisasi gagal: ${e.message}`
                : 'Sinkronisasi gagal.',
            ),
        },
      )
    }
  }

  const isLoading = exportMutation.isPending || syncMutation.isPending

  return (
    <div className="mb-3">
      <div className="flex flex-wrap gap-3">
        {/* date range */}
        <div className="w-40">
          <Input
            label="Dari"
            type="date"
            value={filter.dateFrom ?? ''}
            onChange={(e) => onChange({ dateFrom: e.target.value || undefined })}
          />
        </div>
        <div className="w-40">
          <Input
            label="Sampai"
            type="date"
            value={filter.dateTo ?? ''}
            onChange={(e) => onChange({ dateTo: e.target.value || undefined })}
          />
        </div>

        {/* product */}
        <div className="w-56">
          <Select
            label="Produk"
            value={filter.productId ? String(filter.productId) : ''}
            onChange={(e) =>
              onChange({ productId: e.target.value === '' ? undefined : Number(e.target.value) })
            }
            options={[
              { value: '', label: 'Semua' },
              ...(productsQuery.data?.items ?? []).map((p) => ({
                value: String(p.id),
                label: `${p.sku} — ${p.name}`,
              })),
            ]}
          />
        </div>

        {/* category */}
        <div className="w-48">
          <Select
            label="Kategori"
            value={filter.categoryId ? String(filter.categoryId) : ''}
            onChange={(e) =>
              onChange({ categoryId: e.target.value === '' ? undefined : Number(e.target.value) })
            }
            options={[
              { value: '', label: 'Semua' },
              ...(categoriesQuery.data?.items ?? []).map((c) => ({
                value: String(c.id),
                label: c.name,
              })),
            ]}
          />
        </div>

        {/* party (supplier / customer) */}
        {partyOptions && partyLabel ? (
          <div className="w-48">
            <Select
              label={partyLabel}
              value={partyValue ?? ''}
              onChange={(e) => onPartyChange?.(e.target.value)}
              options={[{ value: '', label: 'Semua' }, ...partyOptions]}
            />
          </div>
        ) : null}

        {/* export target toggle + button */}
        <div className="ml-auto flex items-end gap-2">
          {/* toggle: Excel / Google Sheets */}
          <div className="flex h-10 overflow-hidden rounded-md border border-neutral-300">
            <button
              type="button"
              onClick={() => setExportTarget('excel')}
              className={`flex items-center gap-1.5 px-3 text-sm font-medium transition-colors ${
                exportTarget === 'excel'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-neutral-600 hover:bg-neutral-50'
              }`}
            >
              <FileSpreadsheet aria-hidden="true" className="h-4 w-4" />
              Excel
            </button>
            <div className="w-px bg-neutral-300" />
            <button
              type="button"
              onClick={() => setExportTarget('sheets')}
              className={`flex items-center gap-1.5 px-3 text-sm font-medium transition-colors ${
                exportTarget === 'sheets'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-neutral-600 hover:bg-neutral-50'
              }`}
            >
              <Sheet aria-hidden="true" className="h-4 w-4" />
              Google Sheets
            </button>
          </div>

          <Button
            variant="secondary"
            onClick={doExport}
            loading={isLoading}
          >
            Export
          </Button>
        </div>
      </div>

      {extra}

      {exportSuccess ? (
        <p role="status" className="mt-2 rounded-md bg-success-50 px-3 py-2 text-sm text-success-800">
          {exportSuccess}
        </p>
      ) : null}

      {exportError ? (
        <p role="alert" className="mt-2 rounded-md bg-destructive-50 px-3 py-2 text-sm text-destructive-700">
          {exportError}
        </p>
      ) : null}
    </div>
  )
}
