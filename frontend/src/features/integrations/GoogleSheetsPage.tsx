/**
 * Integrasi Google Sheets (PRD 6.12): status hanya dari backend.
 * Saat belum dikonfigurasi: tampilkan status Not Configured + pesan jelas.
 * Tidak ada sinkronisasi/koneksi palsu.
 */

import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '@/components/shared'
import { Badge, Button, EmptyState, LoadingIndicator } from '@/components/ui'
import { useIntegrationStatus, useSyncNow } from '@/hooks/useIntegration'

const CATEGORIES = [
  { key: 'inventory' as const, label: 'Laporan Persediaan' },
  { key: 'purchases' as const, label: 'Laporan Pembelian' },
  { key: 'sales' as const, label: 'Laporan Penjualan' },
]

export function GoogleSheetsPage() {
  const statusQuery = useIntegrationStatus()
  const sync = useSyncNow()
  const [error, setError] = useState<string | null>(null)

  if (statusQuery.isPending) {
    return (
      <div className="flex justify-center py-16">
        <LoadingIndicator label="Memuat status integrasi" />
      </div>
    )
  }

  const status = statusQuery.data
  const notConfigured = !status?.configured

  return (
    <div>
      <PageHeader
        title="Integrasi Google Sheets"
        description="Sinkronisasi laporan ke Google Sheets melalui backend. Kredensial tidak pernah disimpan di frontend."
      />

      <div className="flex flex-col gap-4">
        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant={notConfigured ? 'warning' : 'success'}>
              {notConfigured ? 'Not Configured' : 'Connected'}
            </Badge>
            <span className="text-sm text-neutral-600">
              {notConfigured
                ? 'Integrasi belum dikonfigurasi di backend.'
                : `Akun: ${status?.connectedAccount ?? '—'} — Spreadsheet: ${status?.spreadsheetName ?? '—'}`}
            </span>
          </div>
          <p className="mt-3 text-sm text-neutral-500">
            {notConfigured
              ? 'Hubungkan akun Google dan tentukan spreadsheet melalui konfigurasi backend. Setelah aktif, status koneksi, riwayat sinkronisasi, dan aksi Sinkronkan akan tersedia di sini.'
              : `Sinkronisasi terakhir: ${status?.lastSyncAt ?? '—'}`}
          </p>
        </div>

        <div className="rounded-lg border border-neutral-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-semibold text-neutral-900">Kategori Sinkronisasi</h2>
          <ul className="flex flex-col gap-2">
            {CATEGORIES.map((c) => (
              <li key={c.key} className="flex items-center justify-between">
                <span className="text-sm text-neutral-700">{c.label}</span>
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
                  disabled={notConfigured}
                  onClick={() => {
                    setError(null)
                    sync.mutate(c.key, {
                      onError: (e) =>
                        setError(e instanceof Error ? e.message : 'Sinkronisasi gagal.'),
                    })
                  }}
                >
                  Sinkronkan
                </Button>
              </li>
            ))}
          </ul>
          {error ? (
            <p role="alert" className="mt-3 rounded-md bg-destructive-50 px-3 py-2 text-sm text-destructive-700">
              {error}
            </p>
          ) : null}
        </div>

        <section className="rounded-lg border border-neutral-200 bg-white">
          <h2 className="border-b border-neutral-200 px-4 py-3 text-sm font-semibold text-neutral-900">
            Riwayat Sinkronisasi
          </h2>
          {status && status.history.length > 0 ? (
            <ul className="divide-y divide-neutral-100">
              {status.history.map((h) => (
                <li key={h.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span>{CATEGORIES.find((c) => c.key === h.category)?.label ?? h.category}</span>
                  <span className="text-neutral-500">{h.status}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4">
              <EmptyState
                title="Belum ada riwayat sinkronisasi"
                description="Riwayat akan muncul setelah integrasi aktif dan sinkronisasi pertama dijalankan."
              />
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
