/** Profil pengguna: info akun dan ganti kata sandi. */

import { useState } from 'react'
import { PageHeader } from '@/components/shared'
import { Badge, Button, Input } from '@/components/ui'
import { ROLE_LABELS } from '@/config/permissions'
import { useAuth } from '@/features'
import { useChangePassword } from '@/hooks/useUsers'
import type { ApiError } from '@/api'

export function ProfilePage() {
  const { session } = useAuth()
  const user = session?.user

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string> | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const changePassword = useChangePassword()

  const handleChangePassword = () => {
    setFieldErrors(null)
    setSuccessMsg(null)

    if (newPassword !== confirmPassword) {
      setFieldErrors({ confirm: 'Konfirmasi kata sandi tidak cocok.' })
      return
    }

    changePassword.mutate(
      {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      },
      {
        onSuccess: () => {
          setSuccessMsg('Kata sandi berhasil diubah.')
          setCurrentPassword('')
          setNewPassword('')
          setConfirmPassword('')
        },
        onError: (e) => {
          const apiErr = e as ApiError
          if (apiErr.fieldErrors) {
            const flat: Record<string, string> = {}
            for (const [key, msgs] of Object.entries(apiErr.fieldErrors)) {
              flat[key] = msgs[0] ?? ''
            }
            setFieldErrors(flat)
          } else {
            setFieldErrors({ general: e instanceof Error ? e.message : 'Gagal mengubah kata sandi.' })
          }
        },
      },
    )
  }

  return (
    <div>
      <PageHeader title="Profil" description="Informasi akun dan kata sandi Anda." />
      {user ? (
        <div className="flex flex-col gap-6 max-w-xl">
          {/* Info akun */}
          <div className="grid gap-4 rounded-lg border border-neutral-200 bg-white p-6">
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
          </div>

          {/* Ganti kata sandi */}
          <div className="grid gap-4 rounded-lg border border-neutral-200 bg-white p-6">
            <h2 className="text-sm font-semibold text-neutral-900">Ganti Kata Sandi</h2>
            <Input
              label="Kata Sandi Lama"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Kata sandi saat ini"
            />
            {fieldErrors?.current_password ? (
              <p className="text-sm text-destructive-600">{fieldErrors.current_password}</p>
            ) : null}
            <Input
              label="Kata Sandi Baru"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min. 8 karakter, huruf besar + angka"
            />
            <Input
              label="Konfirmasi Kata Sandi Baru"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kata sandi baru"
            />
            {fieldErrors?.confirm || fieldErrors?.password ? (
              <p className="text-sm text-destructive-600">
                {fieldErrors.confirm ?? fieldErrors.password}
              </p>
            ) : null}
            {fieldErrors?.general ? (
              <p role="alert" className="text-sm text-destructive-600">
                {fieldErrors.general}
              </p>
            ) : null}
            {successMsg ? (
              <p role="status" className="text-sm text-success-600">
                {successMsg}
              </p>
            ) : null}
            <Button
              loading={changePassword.isPending}
              onClick={handleChangePassword}
              className="self-start"
            >
              Simpan Kata Sandi
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
