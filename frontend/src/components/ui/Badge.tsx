import type { ReactNode } from 'react'

/**
 * Badge status variants aligned with PRD color semantics:
 * green = success/completed, red = error/destructive, amber = warning/pending,
 * blue = informational, gray = neutral/inactive.
 */
export type BadgeVariant = 'success' | 'destructive' | 'warning' | 'info' | 'neutral'

export interface BadgeProps {
  variant?: BadgeVariant
  /** Readable status label (never color-only, PRD section 8.3). */
  children: ReactNode
  /** Optional extra classes, e.g. margin. */
  className?: string
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-success-100 text-success-800 border-success-200',
  destructive: 'bg-destructive-100 text-destructive-800 border-destructive-200',
  warning: 'bg-warning-100 text-warning-800 border-warning-200',
  info: 'bg-info-100 text-info-800 border-info-200',
  neutral: 'bg-neutral-100 text-neutral-700 border-neutral-200',
}

/**
 * Status badge with a readable text label. Color is never the only signal.
 */
export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${variantClasses[variant]} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`inline-block h-1.5 w-1.5 rounded-full ${
          variant === 'success'
            ? 'bg-success-600'
            : variant === 'destructive'
              ? 'bg-destructive-600'
              : variant === 'warning'
                ? 'bg-warning-600'
                : variant === 'info'
                  ? 'bg-info-600'
                  : 'bg-neutral-500'
        }`}
      />
      {children}
    </span>
  )
}
