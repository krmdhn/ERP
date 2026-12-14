/**
 * Generic responsive data table with built-in loading / empty / error
 * states. On mobile it renders rows as stacked definition cards to avoid
 * horizontal overflow (PRD 8.2, 8.4).
 */

import type { ReactNode } from 'react'
import { EmptyState, ErrorState, LoadingIndicator } from '@/components/ui'

export interface DataTableColumn<T> {
  key: string
  header: string
  render: (row: T) => ReactNode
  align?: 'left' | 'right' | 'center'
  /** Hide this column on small screens. */
  hideOnMobile?: boolean
}

export interface DataTableProps<T> {
  columns: Array<DataTableColumn<T>>
  rows: T[] | undefined
  getRowKey: (row: T) => string | number
  loading: boolean
  error?: unknown
  onRetry?: () => void
  emptyTitle?: string
  emptyDescription?: string
}

const alignClass = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
} as const

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  loading,
  error,
  onRetry,
  emptyTitle = 'Belum ada data',
  emptyDescription,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingIndicator label="Memuat data" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4">
        <ErrorState
          title="Gagal memuat data"
          message={error instanceof Error ? error.message : 'Terjadi kesalahan. Coba lagi.'}
          onRetry={onRetry}
        />
      </div>
    )
  }

  if (!rows || rows.length === 0) {
    return (
      <div className="p-4">
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </div>
    )
  }

  return (
    <>
      {/* Mobile: stacked cards */}
      <ul className="flex flex-col gap-2 md:hidden">
        {rows.map((row) => (
          <li
            key={getRowKey(row)}
            className="rounded-lg border border-neutral-200 bg-white p-3 text-sm"
          >
            {columns.map((col) => (
              <div key={col.key} className="flex justify-between gap-3 py-1">
                <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-neutral-400">
                  {col.header}
                </span>
                <span className="min-w-0 break-words text-right text-neutral-800">
                  {col.render(row)}
                </span>
              </div>
            ))}
          </li>
        ))}
      </ul>

      {/* Desktop: table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-2.5 font-medium ${alignClass[col.align ?? 'left']}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 bg-white">
            {rows.map((row) => (
              <tr key={getRowKey(row)} className="hover:bg-neutral-50">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-2.5 ${alignClass[col.align ?? 'left']}`}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
