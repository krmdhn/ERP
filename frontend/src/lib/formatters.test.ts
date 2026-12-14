import { describe, expect, it } from 'vitest'
import {
  formatDateId,
  formatDateTimeId,
  formatNumberId,
  formatRupiah,
} from './formatters'

describe('formatRupiah', () => {
  it('formats whole amounts with Indonesian grouping', () => {
    expect(formatRupiah(1500000)).toBe('Rp1.500.000')
  })

  it('formats zero', () => {
    expect(formatRupiah(0)).toBe('Rp0')
  })

  it('does not show decimals for whole rupiah values', () => {
    expect(formatRupiah(123456)).toBe('Rp123.456')
  })

  it('treats null and undefined as 0', () => {
    expect(formatRupiah(null)).toBe('Rp0')
    expect(formatRupiah(undefined)).toBe('Rp0')
  })

  it('treats non-finite numbers as 0', () => {
    expect(formatRupiah(Number.NaN)).toBe('Rp0')
  })

  it('formats negative amounts', () => {
    expect(formatRupiah(-25000)).toBe('-Rp25.000')
  })
})

describe('formatNumberId', () => {
  it('uses dot as thousands separator', () => {
    expect(formatNumberId(1234567)).toBe('1.234.567')
  })

  it('uses comma as decimal separator', () => {
    expect(formatNumberId(1234.5)).toBe('1.234,5')
  })

  it('treats null and undefined as 0', () => {
    expect(formatNumberId(null)).toBe('0')
    expect(formatNumberId(undefined)).toBe('0')
  })

  it('respects max fraction digits option', () => {
    expect(formatNumberId(1234.567, { maximumFractionDigits: 2 })).toBe('1.234,57')
  })
})

describe('formatDateId', () => {
  it('formats an ISO date in Indonesian', () => {
    // Date-only ISO strings are parsed as UTC midnight; the date part is
    // stable for a UTC-formatter reading UTC components.
    const result = formatDateId('2025-01-15')
    expect(result).toMatch(/15/)
    expect(result).toMatch(/Januari/)
    expect(result).toMatch(/2025/)
  })

  it('accepts a Date object', () => {
    const result = formatDateId(new Date(2025, 2, 8)) // 8 March 2025 local
    expect(result).toMatch(/8/)
    expect(result).toMatch(/Maret/)
    expect(result).toMatch(/2025/)
  })

  it('throws a TypeError for invalid dates', () => {
    expect(() => formatDateId('bukan-tanggal')).toThrow(TypeError)
  })
})

describe('formatDateTimeId', () => {
  it('formats with Jakarta timezone', () => {
    // 2025-01-15 09:30 UTC = 16:30 WIB
    const result = formatDateTimeId(new Date('2025-01-15T09:30:00Z'))
    expect(result).toMatch(/15/)
    expect(result).toMatch(/Januari/)
    expect(result).toMatch(/2025/)
    expect(result).toMatch(/16.30/)
  })

  it('uses the Jakarta date when UTC is the previous day', () => {
    // 2025-01-15 20:00 UTC = 2025-01-16 03:00 WIB
    const result = formatDateTimeId(new Date('2025-01-15T20:00:00Z'))
    expect(result).toMatch(/16/)
    expect(result).toMatch(/Januari/)
    expect(result).toMatch(/03.00/)
  })

  it('throws a TypeError for invalid dates', () => {
    expect(() => formatDateTimeId('invalid')).toThrow(TypeError)
  })
})
