import { forwardRef, useId } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label: string
  /** Validation error shown below the input (Indonesian). */
  error?: string
  /** Show the required marker (*) next to the label. */
  required?: boolean
  /** Optional hint text shown below the input (superseded by error). */
  hint?: string
  /** Trailing adornment, e.g. unit label or toggle. */
  endAdornment?: ReactNode
}

/**
 * Text input with accessible label, required marker and inline
 * validation error (PRD section 8.4).
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    { label, error, required = false, hint, endAdornment, className = '', id, ...rest },
    ref,
  ) => {
    const generatedId = useId()
    const inputId = id ?? generatedId
    const errorId = error ? `${inputId}-error` : undefined
    const hintId = !error && hint ? `${inputId}-hint` : undefined

    return (
      <div className="flex w-full flex-col gap-1.5">
        <label htmlFor={inputId} className="text-sm font-medium text-neutral-700">
          {label}
          {required ? (
            <span className="ml-0.5 text-destructive-600" aria-hidden="true">
              *
            </span>
          ) : null}
          {required ? <span className="sr-only">(wajib)</span> : null}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={errorId ?? hintId}
            className={`h-10 w-full rounded-md border bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 ${
              error
                ? 'border-destructive-400 focus:border-destructive-500'
                : 'border-neutral-300 focus:border-primary-500'
            } ${endAdornment ? 'pr-16' : ''} ${className}`}
            {...rest}
          />
          {endAdornment ? (
            <span className="absolute inset-y-0 right-3 flex items-center text-sm text-neutral-500">
              {endAdornment}
            </span>
          ) : null}
        </div>
        {error ? (
          <p id={errorId} role="alert" className="text-xs text-destructive-600">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="text-xs text-neutral-500">
            {hint}
          </p>
        ) : null}
      </div>
    )
  },
)

Input.displayName = 'Input'
