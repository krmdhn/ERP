/** Generic helpers for the in-memory mock store. */

import type { ListQuery, Paginated } from '@/types'

export function matches(haystack: string | undefined, needle: string | undefined): boolean {
  if (!needle) return true
  return (haystack ?? '').toLowerCase().includes(needle.trim().toLowerCase())
}

export function paginate<T>(items: T[], query: ListQuery = {}): Paginated<T> {
  const page = Math.max(1, query.page ?? 1)
  const pageSize = Math.min(50, Math.max(1, query.pageSize ?? 10))
  const total = items.length
  const start = (page - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    total,
    page,
    pageSize,
  }
}

export function delay(ms = 200): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}
