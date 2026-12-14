/**
 * Honest module placeholder (PRD section 16): feature pages that have not
 * been implemented yet show a clear "under construction" state. No fake
 * data, no dead buttons.
 */

import { Construction } from 'lucide-react'
import { EmptyState } from '@/components/ui'

export interface ModulePlaceholderProps {
  /** Indonesian module name, e.g. "Manajemen Produk". */
  title: string
  /** One-line scope of the module. */
  description: string
}

export function ModulePlaceholder({ title, description }: ModulePlaceholderProps) {
  return (
    <section aria-labelledby="module-title">
      <div className="mb-4 flex items-center gap-2 text-neutral-400">
        <Construction aria-hidden="true" className="h-5 w-5" />
        <span className="text-xs font-medium uppercase tracking-wider">Modul dalam pengembangan</span>
      </div>
      <h1 id="module-title" className="mb-6 text-xl font-bold text-neutral-900">
        {title}
      </h1>
      <EmptyState
        title="Modul ini akan diimplementasikan pada fase berikutnya"
        description={`${description} Antarmuka, service, dan validasi modul ini menyusul sesuai urutan fase pada PRD. Status: UI PENDING / API PENDING.`}
      />
    </section>
  )
}
