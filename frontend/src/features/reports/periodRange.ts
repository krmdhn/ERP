/**
 * Preset rentang tanggal untuk toolbar laporan.
 * Dipisah dari komponen agar fast-refresh tetatap efektif.
 */

export function periodRange(months: number): { dateFrom: string; dateTo: string } {
  const today = new Date()
  const pad   = (n: number) => String(n).padStart(2, '0')
  const fmt   = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const from  = new Date(today.getFullYear(), today.getMonth() - (months - 1), 1)
  return { dateFrom: fmt(from), dateTo: fmt(today) }
}
