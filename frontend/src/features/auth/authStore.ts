import { createContext } from 'react'
import type { AuthSession, LoginCredentials, Permission } from '@/types'

export interface AuthContextValue {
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

export const AuthContext = createContext<AuthContextValue | null>(null)
