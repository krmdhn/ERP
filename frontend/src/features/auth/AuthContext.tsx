/**
 * Authentication context (PRD section 6.1).
 *
 * Session lifecycle:
 * - On mount: attempt to hydrate from backend via GET /api/auth/me so that
 *   a page refresh does not force the user to log in again while the
 *   Sanctum cookie is still valid (BUG-003/014 fix).
 * - In mock mode: no hydration call — mock auth is always in-memory only.
 * - Session lives in memory; no token in localStorage (PRD section 10).
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { env } from '@/config'
import { getAuthService } from '@/services'
import { apiRequest, ApiError } from '@/api'
import type { AuthSession, LoginCredentials, Permission, User } from '@/types'

interface AuthContextValue {
  session: AuthSession | null
  /** True while the initial hydration OR a login/logout call is in-flight. */
  isAuthenticating: boolean
  /** True after the initial hydration attempt has completed (success or fail). */
  isHydrated: boolean
  error: string | null
  login: (credentials: LoginCredentials) => Promise<boolean>
  logout: () => Promise<void>
  hasPermission: (permission: Permission) => boolean
  /** Clear any displayed error message. */
  clearError: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null)
  const [isAuthenticating, setIsAuthenticating] = useState(!env.useMock) // true during hydration
  const [isHydrated, setIsHydrated] = useState(env.useMock) // mock: already "hydrated"
  const [error, setError] = useState<string | null>(null)

  // ── BUG-003/014 fix: hydrate session on mount ──────────────────────────────
  useEffect(() => {
    if (env.useMock) return // mock mode: no server session to restore

    let cancelled = false

    apiRequest<{ data: User }>('/api/auth/me')
      .then((res) => {
        if (!cancelled) setSession({ user: res.data })
      })
      .catch((err) => {
        if (cancelled) return
        // 401 = no active session — not an error, just not logged in
        if (err instanceof ApiError && err.status === 401) {
          setSession(null)
        } else if (err instanceof ApiError && err.status === 'NETWORK') {
          // Network unavailable — show retry message, stay on loading until hydrated
          setError('Koneksi ke server gagal. Periksa jaringan Anda.')
        }
        // Other errors: treat as unauthenticated
        setSession(null)
      })
      .finally(() => {
        if (!cancelled) {
          setIsAuthenticating(false)
          setIsHydrated(true)
        }
      })

    return () => { cancelled = true }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(async (credentials: LoginCredentials) => {
    setError(null)
    setIsAuthenticating(true)
    try {
      const result = await getAuthService().login(credentials)
      setSession(result)
      return true
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : 'Terjadi kesalahan. Coba beberapa saat lagi.',
      )
      return false
    } finally {
      setIsAuthenticating(false)
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await getAuthService().logout()
    } finally {
      // In-memory session is always cleared, even if the backend call fails.
      setSession(null)
    }
  }, [])

  const hasPermission = useCallback(
    (permission: Permission) =>
      session?.user.permissions.includes(permission) ?? false,
    [session],
  )

  const clearError = useCallback(() => setError(null), [])

  const value = useMemo(
    () => ({
      session,
      isAuthenticating,
      isHydrated,
      error,
      login,
      logout,
      hasPermission,
      clearError,
    }),
    [session, isAuthenticating, isHydrated, error, login, logout, hasPermission, clearError],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within <AuthProvider>')
  }
  return ctx
}
