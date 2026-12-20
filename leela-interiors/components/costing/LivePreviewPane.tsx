'use client'

import { useState, useEffect, useRef } from 'react'
import { Eye, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatINR } from '@/lib/format'
import { FORM_SECTION_LABELS, type FormSectionId } from './sections'

// Desktop (lg+): side pane with its own scroll, independent of the form. Below lg: hidden until the floating
// "Preview" button opens it as a full-screen overlay.
// The pane sits on a darker "desk" canvas with the document as a raised white sheet, so it reads as a
// separate surface from the (light grey, white-card) form beside it.
export function LivePreviewPane({
  children,
  grandTotal,
  activeSection,
}: {
  children: React.ReactNode
  grandTotal?: number
  // Form card being edited; the matching part of the document is scrolled into view (it is highlighted by CostingPreview)
  activeSection?: FormSectionId | null
}) {
  const [open, setOpen] = useState(false)
  const paneRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!activeSection) return
    paneRef.current
      ?.querySelector(`[data-preview-section="${activeSection}"]`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [activeSection])

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-30 h-11 rounded-full px-4 shadow-lg lg:hidden print:hidden"
      >
        <Eye className="h-4 w-4" />
        Preview
      </Button>

      <div
        ref={paneRef}
        className={
          open
            ? 'fixed inset-0 z-60 block overflow-y-auto bg-bg-canvas lg:static lg:z-auto lg:w-2/5 lg:overflow-y-auto lg:shadow-[inset_10px_0_12px_-10px_rgba(0,0,0,0.25)]'
            : 'hidden bg-bg-canvas lg:block lg:w-2/5 lg:overflow-y-auto lg:shadow-[inset_10px_0_12px_-10px_rgba(0,0,0,0.25)]'
        }
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-black/10 bg-bg-canvas/90 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-status-paid opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-status-paid" />
            </span>
            <p className="text-xs font-semibold uppercase tracking-wider text-text-primary">Live Preview</p>
            <span className="hidden truncate text-xs text-text-muted xl:inline">
              {activeSection ? `· Editing: ${FORM_SECTION_LABELS[activeSection]}` : '· updates as you type'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {grandTotal !== undefined && (
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
                Total {formatINR(Math.round(grandTotal))}
              </span>
            )}
            <button
              onClick={() => setOpen(false)}
              className="flex h-10 w-10 items-center justify-center rounded-md text-text-primary lg:hidden"
              aria-label="Close preview"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-4 pb-10 lg:p-6 lg:pb-12">
          <div className="overflow-x-auto rounded-md bg-white shadow-xl ring-1 ring-black/10">
            <div className="min-w-140 lg:min-w-0">{children}</div>
          </div>
        </div>
      </div>
    </>
  )
}
