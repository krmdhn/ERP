/**
 * Application shell: sidebar (desktop) + mobile drawer + topbar +
 * main content area with breadcrumbs (PRD sections 5, 8.2).
 */

import { useState, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { Breadcrumbs } from './Breadcrumbs'
import { MobileNavDrawer } from './MobileNavDrawer'

export function AppShell({ children }: { children?: ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const { pathname } = useLocation()

  return (
    <div className="flex min-h-screen bg-neutral-50">
      <Sidebar />
      <MobileNavDrawer open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileNav={() => setMobileNavOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div key={pathname} className="ui-page">
            <Breadcrumbs />
            {children ?? <Outlet />}
          </div>
        </main>
      </div>
    </div>
  )
}
