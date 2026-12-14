/**
 * Nilai Persediaan (PRD 6.11 + 13.1): metode costing belum disetujui.
 * Halaman menampilkan state "belum dikonfigurasi" — tanpa angka karangan.
 */

import { AlertTriangle } from 'lucide-react'
import { PageHeader } from '@/components/shared'
import { useValuationReport } from '@/hooks/useReports'

export function ValuationReportPage() {
  const query = useValuationReport()

  return (
    <div>
      <PageHeader
        title="Nilai Persediaan"
        description="Penilaian persediaan menunggu persetujuan metode costing."
      />
      <div className="flex flex-col items-center gap-4 rounded-lg border border-warning-200 bg-warning-50 px-6 py-12 text-center">
        <AlertTriangle aria-hidden="true" className="h-10 w-10 text-warning-600" />
        <h2 className="text-lg font-semibold text-warning-800">Belum Dikonfigurasi</h2>
        <p className="max-w-lg text-sm text-neutral-700">
          Perhitungan nilai persediaan memerlukan metode costing yang disetujui
          (usulan saat ini: Moving Weighted Average — masih menunggu keputusan,
          lihat PRD bagian 13.1). Angka tidak ditampilkan sebelum backend
          menyediakan hasil perhitungan yang tervalidasi.
        </p>
        {query.isError ? (
          <p className="text-xs text-neutral-500">
            {(query.error as Error).message}
          </p>
        ) : null}
      </div>
    </div>
  )
}
