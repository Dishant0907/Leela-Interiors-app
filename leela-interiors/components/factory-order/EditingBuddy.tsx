'use client'

import { useEffect, useRef, useState } from 'react'

const STORAGE_KEY = 'factory-editing-buddy-pos'
const MARGIN = 8

export type BuddyNote = { kind: 'saving' } | { kind: 'saved' } | { kind: 'error'; text: string }

type Pos = { right: number; bottom: number }

function defaultPos(): Pos {
  // Mobile has a bottom tab bar, so start above it.
  return window.innerWidth < 768 ? { right: 12, bottom: 88 } : { right: 24, bottom: 24 }
}

function clamp(pos: Pos, el: HTMLElement | null): Pos {
  const w = el?.offsetWidth ?? 120
  const h = el?.offsetHeight ?? 120
  return {
    right: Math.min(Math.max(pos.right, MARGIN), Math.max(MARGIN, window.innerWidth - w - MARGIN)),
    bottom: Math.min(Math.max(pos.bottom, MARGIN), Math.max(MARGIN, window.innerHeight - h - MARGIN)),
  }
}

// A small cartoon carpenter that floats above the page and says which section is being edited.
// Fixed-position (never moves page content), semi-transparent, draggable, tap to fold the speech bubble.
export function EditingBuddy({ label, note }: { label: string | null; note?: BuddyNote | null }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; start: Pos; moved: boolean } | null>(null)
  const [pos, setPos] = useState<Pos | null>(null)
  const [dragging, setDragging] = useState(false)
  const [folded, setFolded] = useState(false)

  useEffect(() => {
    let initial = defaultPos()
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
      if (saved && typeof saved.right === 'number' && typeof saved.bottom === 'number') initial = saved
    } catch {}
    setPos(clamp(initial, rootRef.current))

    const onResize = () => setPos((p) => (p ? clamp(p, rootRef.current) : p))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!pos) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, start: pos, moved: false }
    setDragging(true)
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    d.moved = true
    setPos(clamp({ right: d.start.right - dx, bottom: d.start.bottom - dy }, rootRef.current))
  }

  function onPointerUp() {
    const d = drag.current
    drag.current = null
    setDragging(false)
    if (!d) return
    if (d.moved) {
      setPos((p) => {
        if (p) {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(p))
          } catch {}
        }
        return p
      })
    } else {
      setFolded((f) => !f)
    }
  }

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      title="Drag me anywhere. Tap me to hide or show my message."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{
        right: pos?.right ?? 24,
        bottom: pos?.bottom ?? 24,
        visibility: pos ? 'visible' : 'hidden',
        touchAction: 'none',
      }}
      className={`fixed z-40 flex cursor-grab select-none flex-col items-end gap-1 transition-opacity print:hidden ${
        dragging ? 'cursor-grabbing opacity-100' : 'opacity-85 hover:opacity-100'
      }`}
    >
      {note ? (
        // Save feedback always shows, even if the section bubble is folded.
        <div
          className={`relative max-w-[13rem] rounded-2xl border-2 px-3 py-2 text-base font-semibold leading-snug shadow-md ${
            note.kind === 'saved'
              ? 'border-green-500 bg-green-50 text-green-900'
              : note.kind === 'error'
                ? 'border-red-500 bg-red-50 text-red-900'
                : 'border-sky-400 bg-sky-50 text-sky-900'
          }`}
        >
          {note.kind === 'saving' && <>Saving… please wait</>}
          {note.kind === 'saved' && <>✓ Saved! All your work is safe.</>}
          {note.kind === 'error' && <>Oops, not saved. {note.text}</>}
          <span
            className={`absolute -bottom-[9px] right-9 h-4 w-4 rotate-45 border-b-2 border-r-2 ${
              note.kind === 'saved'
                ? 'border-green-500 bg-green-50'
                : note.kind === 'error'
                  ? 'border-red-500 bg-red-50'
                  : 'border-sky-400 bg-sky-50'
            }`}
          />
        </div>
      ) : (
        !folded && (
          <div className="relative max-w-[13rem] rounded-2xl border-2 border-amber-400 bg-amber-50 px-3 py-2 text-sm font-semibold leading-snug text-amber-900 shadow-md">
            {label ? (
              <>
                I&apos;m editing:
                <br />
                <span className="text-base uppercase">{label}</span>
              </>
            ) : (
              <>Click a row and I&apos;ll tell you where you are</>
            )}
            {/* speech-bubble tail */}
            <span className="absolute -bottom-[9px] right-9 h-4 w-4 rotate-45 border-b-2 border-r-2 border-amber-400 bg-amber-50" />
          </div>
        )
      )}
      <div className={dragging ? '' : note?.kind === 'saved' ? 'buddy-hop' : 'buddy-bob'}>
        <svg width="72" height="80" viewBox="0 0 72 80" aria-hidden="true" className="drop-shadow-md">
          {/* body */}
          <path d="M16 78c0-14 8-22 20-22s20 8 20 22z" fill="#2f6f8f" />
          <rect x="30" y="52" width="12" height="8" rx="3" fill="#f2c9a0" />
          {/* head */}
          <circle cx="36" cy="38" r="19" fill="#f6d3ae" stroke="#c99a6b" strokeWidth="1.5" />
          {/* hard hat */}
          <path d="M16 34c0-13 8-20 20-20s20 7 20 20z" fill="#facc15" stroke="#ca9a04" strokeWidth="1.5" />
          <rect x="12" y="32" width="48" height="6" rx="3" fill="#facc15" stroke="#ca9a04" strokeWidth="1.5" />
          <rect x="32" y="9" width="8" height="8" rx="2" fill="#facc15" stroke="#ca9a04" strokeWidth="1.5" />
          {/* face */}
          <circle cx="29" cy="46" r="2.6" fill="#2b2b2b" />
          <circle cx="43" cy="46" r="2.6" fill="#2b2b2b" />
          <circle cx="29.8" cy="45.2" r="0.8" fill="#fff" />
          <circle cx="43.8" cy="45.2" r="0.8" fill="#fff" />
          <path d="M29 53c2 3 12 3 14 0" fill="none" stroke="#8a4b2a" strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="51" r="3" fill="#f4a6a0" opacity="0.6" />
          <circle cx="48" cy="51" r="3" fill="#f4a6a0" opacity="0.6" />
          {/* pencil behind the ear */}
          <rect x="52" y="40" width="3" height="14" rx="1" transform="rotate(20 53 47)" fill="#e0a030" />
          <path d="M55.5 54.5l-1.2 3.6-2.6-2z" fill="#444" transform="rotate(20 53 47)" />
        </svg>
      </div>
      <style>{`
        @keyframes buddy-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-5px) } }
        @keyframes buddy-hop { 0%,100% { transform: translateY(0) } 30% { transform: translateY(-14px) } 55% { transform: translateY(0) } 75% { transform: translateY(-6px) } }
        .buddy-bob { animation: buddy-bob 2.4s ease-in-out infinite; }
        .buddy-hop { animation: buddy-hop 0.7s ease-out 2; }
        @media (prefers-reduced-motion: reduce) { .buddy-bob, .buddy-hop { animation: none; } }
      `}</style>
    </div>
  )
}
