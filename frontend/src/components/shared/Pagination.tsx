/** Simple pagination control synced with the paginated service results. */

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui'

export interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  if (total === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  return (
    <nav
      aria-label="Navigasi halaman"
      className="mt-3 flex flex-wrap items-center justify-between gap-2"
    >
      <p className="text-xs text-neutral-500">
        Menampilkan {from}–{to} dari {total} data
      </p>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          icon={<ChevronLeft aria-hidden="true" className="h-4 w-4" />}
        >
          Sebelumnya
        </Button>
        <span className="text-xs text-neutral-600">
          Hal. {page} / {totalPages}
        </span>
        <Button
          size="sm"
          variant="secondary"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Berikutnya
          <ChevronRight aria-hidden="true" className="ml-1 h-4 w-4" />
        </Button>
      </div>
    </nav>
  )
}
