/**
 * Route guards (PRD section 10): unauthenticated users cannot access
 * protected pages; authenticated users without the required permission
 * get an Access Denied page.
 *
 * BUG-003/014 fix: RequireAuth now waits for session hydration to complete
 * before making any redirect decision. This prevents an immediate redirect
 * to /login on page refresh while the GET /api/auth/me call is in-flight.
 */

import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { AccessDeniedPage } from './AccessDeniedPage'
import { useAuth } from './useAuth'
import type { Permission } from '@/types'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, isHydrated, isAuthenticating, hasPermission } = useAuth()
  const location = useLocation()

  if (!isHydrated || isAuthenticating) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-600 border-t-transparent" />
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  // Admin (no finance.view) must stay inside /pasar or /settings/profile
  const isAdmin = !hasPermission('finance.view')
  if (isAdmin) {
    const { pathname } = location
    const allowed =
      pathname.startsWith('/pasar') ||
      pathname.startsWith('/settings/profile') ||
      pathname === '/login'
    if (!allowed) {
      return <Navigate to="/pasar" replace />
    }
  }

  return <>{children}</>
}

export function RequirePermission({
  permission,
  children,
}: {
  permission: Permission
  children: ReactNode
}) {
  const { hasPermission } = useAuth()
  return <>{hasPermission(permission) ? children : <AccessDeniedPage />}</>
}
