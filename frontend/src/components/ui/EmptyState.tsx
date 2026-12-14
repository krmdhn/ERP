import type { ReactNode } from 'react'

export interface EmptyStateProps {
  /** Short Indonesian title, e.g. "Belum ada data". */
  title: string
  /** Optional longer explanation. */
  description?: string
  /** Optional action, e.g. a "Tambah" button. */
  action?: ReactNode
  className?: string
}

/**
 * Empty state block for pages with no data yet (PRD section 8.4).
 * Icons are intentionally plain: no decorative illustrations.
 */
export function EmptyState({ title, description, action, className = '' }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-300 bg-neutral-50 px-6 py-10 text-center ${className}`}
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="text-neutral-400"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M20 25V25c0 5.25-2.83 9.74-6.5 11.14M4 21V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5M4 17h10m-10-5h10"
        />
      </svg>
      <h3 className="text-sm font-semibold text-neutral-700">{title}</h3>
      {description ? <p className="max-w-sm text-xs text-neutral-500">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  )
}
