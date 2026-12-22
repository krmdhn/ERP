import { Fragment } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { GUDANG_NAV_GROUPS, PASAR_NAV_GROUPS } from './navigation'

function buildLabelMap() {
  const map: Record<string, string> = {}
  for (const g of [...GUDANG_NAV_GROUPS, ...PASAR_NAV_GROUPS]) {
    for (const item of g.items) {
      map[item.path] = item.label
    }
  }
  return map
}

const LABELS = buildLabelMap()

const TOP_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  pasar:     'Pasar',
  master:    'Master Data',
  inventory: 'Inventory',
  sales:     'Penjualan',
  reports:   'Laporan',
  settings:  'Pengaturan',
  expenses:  'Biaya Operasional',
  pilih:     'Pilih Modul',
}

function labelFor(segment: string, segments: string[], index: number): string {
  const full = '/' + segments.slice(0, index + 1).join('/')
  if (LABELS[full]) return LABELS[full]
  if (index === 0) return TOP_LABELS[segment] ?? segment
  return decodeURIComponent(segment)
}

export function Breadcrumbs() {
  const { pathname } = useLocation()
  const segments     = pathname.split('/').filter(Boolean)
  const homeHref     = pathname.startsWith('/pasar') ? '/pasar' : '/dashboard'

  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-neutral-500">
        <li>
          <Link to={homeHref} className="hover:text-primary-700">
            Beranda
          </Link>
        </li>
        {segments.map((segment, i) => {
          const partial = '/' + segments.slice(0, i + 1).join('/')
          return (
            <Fragment key={partial}>
              <li aria-hidden="true" className="text-neutral-300">
                <ChevronRight className="h-3.5 w-3.5" />
              </li>
              <li>
                {i === segments.length - 1 ? (
                  <span aria-current="page" className="font-medium text-neutral-700">
                    {labelFor(segment, segments, i)}
                  </span>
                ) : (
                  <Link to={partial} className="hover:text-primary-700">
                    {labelFor(segment, segments, i)}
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
