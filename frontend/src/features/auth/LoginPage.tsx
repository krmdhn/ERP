/**
 * Login page (PRD section 6.1).
 * Email + password, show/hide password, validation, loading and
 * backend-supplied error display. No other auth methods.
 */

import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Package, ShieldQuestion } from 'lucide-react'
import { Button, Input } from '@/components/ui'
import { env } from '@/config'
import { DEMO_ACCOUNTS } from '@/mocks'
import { ROLE_LABELS } from '@/config/permissions'
import { useAuth } from './AuthContext'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(email: string, password: string): Partial<Record<'email' | 'password', string>> {
  const errors: Partial<Record<'email' | 'password', string>> = {}
  if (!email.trim()) {
    errors.email = 'Email wajib diisi.'
  } else if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Format email tidak valid.'
  }
  if (!password) {
    errors.password = 'Kata sandi wajib diisi.'
  } else if (password.length < 8) {
    errors.password = 'Kata sandi minimal 8 karakter.'
  }
  return errors
}

export function LoginPage() {
  const { login, isAuthenticating, error, session } = useAuth()
  const navigate = useNavigate()
  const location = useLocation() as { state?: { from?: string } }

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<'email' | 'password', string>>>({})

  // Already authenticated users are sent back to the app.
  if (session) {
    return <Navigate to="/dashboard" replace />
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const errors = validate(email, password)
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    void login({ email: email.trim(), password }).then((ok) => {
      if (ok) {
        navigate(location.state?.from ?? '/dashboard', { replace: true })
      }
    })
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-neutral-50 px-4 py-10">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-600 text-white">
          <Package aria-hidden="true" className="h-6 w-6" />
        </span>
        <h1 className="text-xl font-bold text-neutral-900 sm:text-2xl">
          ERP Gudang Terintegrasi
        </h1>
        <p className="text-sm text-neutral-500">Masuk untuk mengelola gudang Anda.</p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-full max-w-sm rounded-lg border border-neutral-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Email"
            type="email"
            name="email"
            autoComplete="email"
            required
            placeholder="nama@perusahaan.co.id"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={fieldErrors.email}
          />
          <Input
            label="Kata Sandi"
            type={showPassword ? 'text' : 'password'}
            name="password"
            autoComplete="current-password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={fieldErrors.password}
            endAdornment={
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="flex h-6 w-6 items-center justify-center rounded text-neutral-400 hover:text-neutral-600"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />
          {error ? (
            <p role="alert" className="rounded-md bg-destructive-50 px-3 py-2 text-sm text-destructive-700">
              {error}
            </p>
          ) : null}
          <Button type="submit" loading={isAuthenticating} className="w-full">
            Masuk
          </Button>
        </div>
      </form>

      {env.useMock ? (
        <section className="w-full max-w-sm rounded-lg border border-warning-200 bg-warning-50 p-4 text-xs text-neutral-700">
          <h2 className="mb-2 flex items-center gap-1.5 font-semibold text-warning-800">
            <ShieldQuestion aria-hidden="true" className="h-4 w-4" />
            Mode DEMO aktif
          </h2>
          <p className="mb-2">
            Backend belum terhubung. Gunakan akun demo (kata sandi:
            <code className="rounded bg-white px-1 py-0.5">demo1234</code>):
          </p>
          <ul className="flex flex-col gap-1">
            {DEMO_ACCOUNTS.map((acc) => (
              <li key={acc.email} className="flex flex-wrap justify-between gap-2">
                <span className="font-medium">{ROLE_LABELS[acc.role]}</span>
                <span className="text-neutral-500">{acc.email}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  )
}
