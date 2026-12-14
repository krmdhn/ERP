export interface LoadingIndicatorProps {
  /** Accessible label announced by screen readers; defaults to "Memuat...". */
  label?: string
  /** Spinner size in pixels. */
  size?: number
  className?: string
}

/**
 * Spinner with an accessible label for loading states.
 */
export function LoadingIndicator({
  label = 'Memuat...',
  size = 24,
  className = '',
}: LoadingIndicatorProps) {
  return (
    <span role="status" className={`inline-flex items-center gap-2 ${className}`}>
      <span
        aria-hidden="true"
        style={{ width: size, height: size }}
        className="inline-block animate-spin rounded-full border-2 border-neutral-300 border-t-primary-600"
      />
      <span className="sr-only">{label}</span>
    </span>
  )
}
