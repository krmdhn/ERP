import { forwardRef, useId } from 'react'
import type { SelectHTMLAttributes } from 'react'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  options: readonly SelectOption[]
  error?: string
  required?: boolean
  /** Text for the disabled placeholder option; defaults to "Pilih". */
  placeholder?: string
}

/**
 * Select input with accessible label, required marker and inline error.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    { label, options, error, required = false, placeholder = 'Pilih', id, className = '', ...rest },
    ref,
  ) => {
    const generatedId = useId()
    const selectId = id ?? generatedId
    const errorId = error ? `${selectId}-error` : undefined

    return (
      <div className="flex w-full flex-col gap-1.5">
        <label htmlFor={selectId} className="text-sm font-medium text-neutral-700">
          {label}
          {required ? (
            <span className="ml-0.5 text-destructive-600" aria-hidden="true">
              *
            </span>
          ) : null}
          {required ? <span className="sr-only">(wajib)</span> : null}
        </label>
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          className={`h-10 w-full appearance-none rounded-md border bg-white px-3 text-sm text-neutral-900 ${
            error
              ? 'border-destructive-400 focus:border-destructive-500'
              : 'border-neutral-300 focus:border-primary-500'
          } ${className}`}
          {...rest}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        {error ? (
          <p id={errorId} role="alert" className="text-xs text-destructive-600">
            {error}
          </p>
        ) : null}
      </div>
    )
  },
)

Select.displayName = 'Select'
