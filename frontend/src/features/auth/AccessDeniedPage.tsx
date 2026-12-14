import { useNavigate } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui'

/** Access Denied page (PRD section 4.6). */
export function AccessDeniedPage() {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <ShieldAlert aria-hidden="true" className="h-12 w-12 text-warning-600" />
      <h1 className="text-xl font-bold text-neutral-900">Akses Ditolak</h1>
      <p className="max-w-md text-sm text-neutral-500">
        Anda tidak memiliki izin untuk mengakses halaman ini. Hubungi
        administrator jika seharusnya Anda memiliki akses.
      </p>
      <Button variant="secondary" size="sm" onClick={() => void navigate('/dashboard')}>
        Kembali ke Dashboard
      </Button>
    </div>
  )
}
