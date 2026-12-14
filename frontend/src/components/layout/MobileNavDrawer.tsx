/**
 * Mobile navigation drawer (PRD section 8.2): slide-in panel with
 * the same permission-filtered menu as the desktop sidebar.
 */

import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { SidebarContent } from './Sidebar'

export interface MobileNavDrawerProps {
  open: boolean
  onClose: () => void
}

export function MobileNavDrawer({ open, onClose }: MobileNavDrawerProps) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
      <div
        className="absolute inset-0 bg-neutral-950/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-white shadow-lg">
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Tutup menu"
          className="absolute right-3 top-3.5 flex h-9 w-9 items-center justify-center rounded-md text-neutral-500 hover:bg-neutral-100"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
        <SidebarContent />
      </div>
    </div>
  )
}
