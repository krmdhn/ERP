import { NavLink, useLocation } from 'react-router-dom'
import { Store, Warehouse } from 'lucide-react'
import { GUDANG_NAV_GROUPS, PASAR_NAV_GROUPS } from './navigation'
import { useAuth } from '@/features'

export function SidebarContent() {
  const { hasPermission } = useAuth()
  const { pathname }      = useLocation()

  const isPasar = pathname.startsWith('/pasar')
  const groups  = isPasar ? PASAR_NAV_GROUPS : GUDANG_NAV_GROUPS

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-14 items-center gap-2.5 border-b border-neutral-200 px-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary-600 text-white">
          {isPasar
            ? <Store    aria-hidden="true" className="h-4 w-4" />
            : <Warehouse aria-hidden="true" className="h-4 w-4" />}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-neutral-900">
            {isPasar ? 'Modul Pasar' : 'Modul Gudang'}
          </p>
          <p className="truncate text-[11px] text-neutral-500">ERP Gudang</p>
        </div>
      </div>

      {/* Nav */}
      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="flex flex-col gap-5">
          {groups.map((group) => {
            const items = group.items.filter((item) => hasPermission(item.permission))
            if (items.length === 0) return null
            return (
              <li key={group.label}>
                <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  {group.label}
                </p>
                <ul className="flex flex-col gap-0.5">
                  {items.map((item) => (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        end={item.path === '/pasar' || item.path === '/dashboard'}
                        className={({ isActive }) =>
                          `ui-nav flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium ${
                            isActive
                              ? 'bg-primary-50 text-primary-700'
                              : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                          }`
                        }
                      >
                        <item.icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}

export function Sidebar() {
  return (
    <aside
      className="hidden w-64 shrink-0 border-r border-neutral-200 bg-white lg:block"
      data-testid="sidebar"
    >
      <SidebarContent />
    </aside>
  )
}
