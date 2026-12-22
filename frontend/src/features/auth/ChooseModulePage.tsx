import { useNavigate } from 'react-router-dom'
import { Store, Warehouse } from 'lucide-react'

export function ChooseModulePage() {
  const navigate = useNavigate()

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-neutral-50 px-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-neutral-900">Pilih Modul</h1>
        <p className="mt-1 text-sm text-neutral-500">Anda masuk sebagai Super Admin. Pilih modul untuk mulai.</p>
      </div>

      <div className="grid w-full max-w-lg grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="ui-card flex flex-col items-center gap-4 rounded-xl border-2 border-neutral-200 bg-white p-8 text-center shadow-sm transition-all hover:border-primary-500 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100 text-primary-600">
            <Warehouse aria-hidden="true" className="h-8 w-8" />
          </span>
          <div>
            <p className="text-lg font-bold text-neutral-900">Gudang</p>
            <p className="mt-1 text-sm text-neutral-500">Kelola stok, barang masuk, penjualan gudang, dan laporan keuangan.</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/pasar')}
          className="ui-card flex flex-col items-center gap-4 rounded-xl border-2 border-neutral-200 bg-white p-8 text-center shadow-sm transition-all hover:border-primary-500 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-warning-100 text-warning-700">
            <Store aria-hidden="true" className="h-8 w-8" />
          </span>
          <div>
            <p className="text-lg font-bold text-neutral-900">Pasar</p>
            <p className="mt-1 text-sm text-neutral-500">Input penjualan pasar, lihat stok pasar, dan laporan penjualan pasar.</p>
          </div>
        </button>
      </div>
    </div>
  )
}
