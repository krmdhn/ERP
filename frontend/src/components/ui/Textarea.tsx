import { forwardRef, useId } from 'react'
import type { TextareaHTMLAttributes } from 'react'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  error?: string
  required?: boolean
  /** Optional hint text shown below the textarea (superseded by error). */
  hint?: string
}

/**
 * Multiline text input with accessible label, required marker and error.
 */
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, required = false, hint, className = '', id, ...rest }, ref) => {
    const generatedId = useId()
    const textareaId = id ?? generatedId
    const errorId = error ? `${textareaId}-error` : undefined
    const hintId = !error && hint ? `${textareaId}-hint` : undefined

    return (
      <div className="flex w-full flex-col gap-1.5">
        <label htmlFor={textareaId} className="text-sm font-medium text-neutral-700">
          {label}
          {required ? (
            <span className="ml-0.5 text-destructive-600" aria-hidden="true">
              *
            </span>
          ) : null}
          {required ? <span className="sr-only">(wajib)</span> : null}
        </label>
        <textarea
          ref={ref}
          id={textareaId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId ?? hintId}
          className={`min-h-20 w-full rounded-md border bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 ${
            error
              ? 'border-destructive-400 focus:border-destructive-500'
              : 'border-neutral-300 focus:border-primary-500'
          } ${className}`}
          {...rest}
        />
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

Textarea.displayName = 'Textarea'
