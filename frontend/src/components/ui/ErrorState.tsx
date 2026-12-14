import { Button } from './Button'

export interface ErrorStateProps {
  /** Short Indonesian title; defaults to "Terjadi kesalahan". */
  title?: string
  /** Human-readable error explanation (never a stack trace). */
  message?: string
  /** Retry callback; renders a "Coba Lagi" button when provided. */
  onRetry?: () => void
  /** Disables the retry button while retrying. */
  retrying?: boolean
  className?: string
}

/**
 * Error state block with an optional retry action (PRD section 8.4).
 */
export function ErrorState({
  title = 'Terjadi kesalahan',
  message = 'Gagal memuat data. Silakan coba lagi.',
  onRetry,
  retrying = false,
  className = '',
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center gap-2 rounded-lg border border-destructive-200 bg-destructive-50 px-6 py-10 text-center ${className}`}
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="text-destructive-600"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.007v.008H12v-.008Z"
        />
      </svg>
      <h3 className="text-sm font-semibold text-destructive-800">{title}</h3>
      {message ? <p className="max-w-sm text-xs text-destructive-700">{message}</p> : null}
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry} loading={retrying} className="mt-2">
          Coba Lagi
        </Button>
      ) : null}
    </div>
  )
}
