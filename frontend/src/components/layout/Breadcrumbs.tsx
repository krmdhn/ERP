/**
 * Breadcrumb navigation derived from the current route path.
 * Labels come from the nav definition; unknown segments fall back to
 * their raw value (e.g. purchase numbers on detail pages).
 */

import { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { NAV_GROUPS } from './navigation'

const LABELS: Record<string, string> = Object.fromEntries(
  NAV_GROUPS.flatMap((g) => g.items.map((item) => [item.path, item.label])),
)

const TOP_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  master: 'Master Data',
  inventory: 'Inventory',
  purchases: 'Pembelian',
  sales: 'Penjualan',
  reports: 'Laporan',
  integrations: 'Integrasi',
  settings: 'Pengaturan',
}

function labelFor(segment: string, fullPath: string, index: number): string {
  if (index === 0) return TOP_LABELS[segment] ?? LABELS[`/${segment}`] ?? segment
  const partial = `/${fullPath.split('/').slice(0, index + 1).join('/')}`
  return LABELS[partial] ?? decodeURIComponent(segment)
}

export function Breadcrumbs() {
  const { pathname } = useLocation()
  const segments = pathname.split('/').filter(Boolean)

  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-neutral-500">
        <li>
          <Link to="/dashboard" className="hover:text-primary-700">
            Beranda
          </Link>
        </li>
        {segments.map((segment, i) => {
          const partial = `/${segments.slice(0, i + 1).join('/')}`
          return (
            <Fragment key={partial}>
              <li aria-hidden="true" className="text-neutral-300">
                <ChevronRight className="h-3.5 w-3.5" />
              </li>
              <li>
                {i === segments.length - 1 ? (
                  <span aria-current="page" className="font-medium text-neutral-700">
                    {labelFor(segment, pathname, i)}
                  </span>
                ) : (
                  <Link to={partial} className="hover:text-primary-700">
                    {labelFor(segment, pathname, i)}
                  </Link>
                )}
              </li>
            </Fragment>
          )
        })}
      </ol>
    </nav>
  )
}
