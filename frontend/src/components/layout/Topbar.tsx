/**
 * Top navigation bar: mobile menu toggle, page title area, user info,
 * logout, and the visible DEMO MODE indicator when mock mode is active.
 */

import { LogOut, Menu } from 'lucide-react'
import { Button } from '@/components/ui'
import { env, ROLE_LABELS } from '@/config'
import { useAuth } from '@/features'

export function Topbar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
  const { session, logout } = useAuth()
  const user = session?.user

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-neutral-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onOpenMobileNav}
        aria-label="Buka menu navigasi"
        className="flex h-9 w-9 items-center justify-center rounded-md text-neutral-600 hover:bg-neutral-100 lg:hidden"
      >
        <Menu aria-hidden="true" className="h-5 w-5" />
      </button>

      <div className="flex-1" />

      {env.useMock ? (
        <span
          data-testid="demo-mode-indicator"
          className="hidden rounded-full border border-warning-300 bg-warning-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-warning-800 sm:inline-flex"
        >
          Demo Mode
        </span>
      ) : null}

      {user ? (
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-neutral-900">{user.name}</p>
            <p className="text-[11px] text-neutral-500">{ROLE_LABELS[user.role]}</p>
          </div>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-700"
          >
            {user.name
              .split(' ')
              .map((part) => part[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </span>
          <Button
            variant="secondary"
            size="sm"
            icon={<LogOut aria-hidden="true" className="h-4 w-4" />}
            onClick={() => void logout()}
          >
            Keluar
          </Button>
        </div>
      ) : null}
    </header>
  )
}
