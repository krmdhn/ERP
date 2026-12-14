/** Profil pengguna: info akun dari sesi. Perubahan akun menunggu kontrak API. */

import { PageHeader } from '@/components/shared'
import { Badge, Input } from '@/components/ui'
import { ROLE_LABELS } from '@/config/permissions'
import { useAuth } from '@/features'

export function ProfilePage() {
  const { session } = useAuth()
  const user = session?.user

  return (
    <div>
      <PageHeader title="Profil" description="Informasi akun Anda pada aplikasi." />
      {user ? (
        <div className="grid max-w-xl gap-4 rounded-lg border border-neutral-200 bg-white p-6">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-100 text-lg font-semibold text-primary-700"
            >
              {user.name
                .split(' ')
                .map((p) => p[0])
                .slice(0, 2)
                .join('')
                .toUpperCase()}
            </span>
            <div>
              <p className="font-semibold text-neutral-900">{user.name}</p>
              <Badge variant="info">{ROLE_LABELS[user.role]}</Badge>
            </div>
          </div>
          <Input label="Nama" disabled value={user.name} onChange={() => undefined} />
          <Input label="Email" disabled value={user.email} onChange={() => undefined} />
          <p className="text-xs text-neutral-500">
            Perubahan nama, email, dan kata sandi akan tersedia setelah backend
            menyediakan kontrak endpoint profil.
          </p>
        </div>
      ) : null}
    </div>
  )
}
