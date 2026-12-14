/**
 * Pure formatting utilities for the Indonesian (id-ID) locale.
 * Timezone: Asia/Jakarta (PRD section 11 — Localization).
 */

const RUPIAH_CURRENCY = 'IDR'
const JAKARTA_TIMEZONE = 'Asia/Jakarta'

/**
 * Format a number as Indonesian Rupiah, e.g. 1500000 -> "Rp1.500.000".
 * Accepts undefined/null and treats them as 0 so it can be used directly
 * on optional API fields.
 */
export function formatRupiah(value: number | null | undefined): string {
  const amount = typeof value === 'number' && Number.isFinite(value) ? value : 0
  const formatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: RUPIAH_CURRENCY,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
  // Intl (id-ID) emits a non-breaking space between "Rp" and the amount;
  // the PRD example format is "Rp3.000" (no space), so normalize it.
  return formatted.replace(/\u00A0/g, '')
}

/**
 * Format a date in Indonesian, e.g. 2025-01-15 -> "15 Januari 2025".
 * The input is interpreted as a local wall-clock date when constructed from
 * ISO date-only strings, so no timezone shift occurs for date-only inputs.
 */
export function formatDateId(date: Date | string | number): string {
  const d = toDate(date)
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d)
}

/**
 * Format a date and time in Indonesian with the Asia/Jakarta timezone,
 * e.g. 2025-01-15T09:30:00Z -> "15 Januari 2025, 16.30".
 */
export function formatDateTimeId(date: Date | string | number): string {
  const d = toDate(date)
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: JAKARTA_TIMEZONE,
  }).format(d)
}

/**
 * Format a number using Indonesian numeric locale conventions,
 * e.g. 12345.5 -> "12.345,5".
 */
export function formatNumberId(
  value: number | null | undefined,
  options?: Intl.NumberFormatOptions,
): string {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 0
  return new Intl.NumberFormat('id-ID', options).format(n)
}

/**
 * Today's date as an ISO date string (yyyy-MM-dd) in Asia/Jakarta.
 */
export function todayIso(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: JAKARTA_TIMEZONE,
  }).format(new Date())
  return parts
}

function toDate(date: Date | string | number): Date {
  const d = date instanceof Date ? date : new Date(date)
  if (Number.isNaN(d.getTime())) {
    throw new TypeError(`Invalid date input: ${String(date)}`)
  }
  return d
}
