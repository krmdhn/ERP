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
import { useAuth } from './AuthContext'
import type { Permission } from '@/types'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, isHydrated, isAuthenticating } = useAuth()
  const location = useLocation()

  // Still waiting for GET /api/auth/me to complete — don't redirect yet.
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
