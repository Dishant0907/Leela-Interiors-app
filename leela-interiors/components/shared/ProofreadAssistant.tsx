'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Sparkles, X } from 'lucide-react'
import { autocorrect } from '@/lib/autocorrect'
import { PROOFREAD_MAX_CHARS, type Suggestion } from '@/lib/validators/proofread'

type Field = HTMLInputElement | HTMLTextAreaElement

const MIN_CHARS = 4
const PANEL_WIDTH = 340

function isProofreadable(el: EventTarget | null): el is Field {
  if (!(el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) return false
  if (el.disabled || el.readOnly || !el.spellcheck) return false
  if (el instanceof HTMLInputElement && el.type !== 'text') return false
  if (el.closest('[role="search"], [data-no-proofread]')) return false
  if (el.placeholder.toLowerCase().startsWith('search')) return false
  return true
}

// Worth sending: has real words, and is not a code, number or id like a GSTIN or phone.
function worthChecking(text: string): boolean {
  if (text.length < MIN_CHARS || text.length > PROOFREAD_MAX_CHARS) return false
  if (!/[A-Za-z]{3}/.test(text)) return false
  if (!/\s/.test(text) && /\d/.test(text)) return false
  return true
}

// React tracks input values itself, so a plain `el.value = x` would be ignored on the next render.
function setFieldValue(el: Field, value: string) {
  const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(el, value)
  el.dispatchEvent(new Event('input', { bubbles: true }))
}

type Panel = { field: Field; suggestions: Suggestion[] }
type Pos = { left: number; top: number }

// Watches every text box in the app. When you leave one you changed, it asks the AI proofreader
// and shows spelling / grammar suggestions right under the box. Nothing changes until you press the tick.
export function ProofreadAssistant() {
  const [panel, setPanel] = useState<Panel | null>(null)
  const [checkingField, setCheckingField] = useState<Field | null>(null)
  const [pos, setPos] = useState<Pos | null>(null)
  const focusValue = useRef(new WeakMap<Field, string>())
  const cache = useRef(new Map<string, Suggestion[]>())
  const abort = useRef<AbortController | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const place = useCallback((field: Field) => {
    const rect = field.getBoundingClientRect()
    const panelH = panelRef.current?.offsetHeight ?? 120
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - Math.min(PANEL_WIDTH, window.innerWidth - 16) - 8)
    const below = rect.bottom + 6
    const top = below + panelH > window.innerHeight - 8 && rect.top - panelH - 6 > 8 ? rect.top - panelH - 6 : below
    setPos((prev) => (prev && prev.left === left && prev.top === top ? prev : { left, top }))
  }, [])

  const runCheck = useCallback(async (field: Field, raw: string) => {
    // The dictionary autocorrect runs on the same blur, so check what it leaves behind.
    const text = autocorrect(raw).result.trim()
    if (!worthChecking(text)) return

    const show = (suggestions: Suggestion[]) => {
      if (suggestions.length === 0 || !field.isConnected) return setPanel(null)
      setPanel({ field, suggestions })
      place(field)
    }

    const hit = cache.current.get(text)
    if (hit) return show(hit)

    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    setCheckingField(field)
    try {
      const res = await fetch('/api/proofread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      })
      const json = (await res.json()) as { data: { suggestions: Suggestion[] } | null }
      if (!json.data) return
      cache.current.set(text, json.data.suggestions)
      show(json.data.suggestions)
    } catch {
      // Proofreading is a nicety: aborted or failed checks just show nothing.
    } finally {
      if (abort.current === controller) setCheckingField(null)
    }
  }, [place])

  useEffect(() => {
    const onFocusIn = (e: FocusEvent) => {
      if (!isProofreadable(e.target)) return
      focusValue.current.set(e.target, e.target.value)
      // Moving into another field (or back into the same one) clears the old suggestions.
      setPanel((p) => (p && p.field === e.target ? p : null))
    }
    const onFocusOut = (e: FocusEvent) => {
      const field = e.target
      if (!isProofreadable(field)) return
      // Clicking a tick/cross in the panel must not count as leaving the field for good.
      if (e.relatedTarget instanceof Node && panelRef.current?.contains(e.relatedTarget)) return
      // Only fields the user actually edited are checked, so just tabbing through costs nothing.
      if (focusValue.current.get(field) === field.value) return
      focusValue.current.set(field, field.value)
      void runCheck(field, field.value)
    }
    document.addEventListener('focusin', onFocusIn)
    document.addEventListener('focusout', onFocusOut)
    return () => {
      document.removeEventListener('focusin', onFocusIn)
      document.removeEventListener('focusout', onFocusOut)
      abort.current?.abort()
    }
  }, [runCheck])

  useEffect(() => {
    if (!panel) return
    let frame = 0
    const reposition = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => (panel.field.isConnected ? place(panel.field) : setPanel(null)))
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPanel(null)
    window.addEventListener('scroll', reposition, true)
    window.addEventListener('resize', reposition)
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', reposition, true)
      window.removeEventListener('resize', reposition)
      window.removeEventListener('keydown', onKey)
    }
  }, [panel, place])

  function remaining(p: Panel, done: Suggestion[]): Panel | null {
    const left = p.suggestions.filter((s) => !done.includes(s))
    return left.length ? { ...p, suggestions: left } : null
  }

  function apply(s: Suggestion) {
    if (!panel) return
    const current = panel.field.value
    if (current.includes(s.original)) setFieldValue(panel.field, current.replace(s.original, s.replacement))
    setPanel(remaining(panel, [s]))
  }

  function applyAll() {
    if (!panel) return
    let next = panel.field.value
    for (const s of panel.suggestions) if (next.includes(s.original)) next = next.replace(s.original, s.replacement)
    setFieldValue(panel.field, next)
    setPanel(null)
  }

  if (panel && pos) {
    return (
      <div
        ref={panelRef}
        role="dialog"
        aria-label="Writing suggestions"
        onMouseDown={(e) => e.preventDefault()}
        style={{ left: pos.left, top: pos.top, width: Math.min(PANEL_WIDTH, window.innerWidth - 16) }}
        className="fixed z-50 rounded-lg border border-border bg-bg-surface p-2 text-xs shadow-lg print:hidden"
      >
        <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
          <span className="flex items-center gap-1.5 font-medium text-text-primary">
            <Sparkles className="h-3.5 w-3.5" /> {panel.suggestions.length === 1 ? '1 suggestion' : `${panel.suggestions.length} suggestions`}
          </span>
          <span className="flex items-center gap-1">
            {panel.suggestions.length > 1 && (
              <button type="button" onClick={applyAll} className="rounded-md px-2 py-1 font-medium text-text-primary hover:bg-muted max-sm:py-2">
                Fix all
              </button>
            )}
            <button type="button" onClick={() => setPanel(null)} className="rounded-md p-1 text-text-muted hover:bg-muted max-sm:p-2" aria-label="Close suggestions">
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        </div>
        <ul className="space-y-1">
          {panel.suggestions.map((s, i) => (
            <li key={`${s.original}-${i}`}>
              <button
                type="button"
                onClick={() => apply(s)}
                className="flex w-full items-start gap-2 rounded-md bg-muted/50 px-2 py-1.5 text-left transition-colors hover:bg-muted active:bg-muted max-sm:py-2.5"
                aria-label={`Use "${s.replacement}" instead of "${s.original}"`}
                title="Click to apply"
              >
                <div className="min-w-0 flex-1">
                  <p className="break-words text-text-primary">
                    <span className="line-through opacity-70">{s.original}</span> → <span className="font-medium">{s.replacement}</span>
                  </p>
                  <p className="text-text-muted">{s.kind}: {s.reason}</p>
                </div>
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-text-primary" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  if (checkingField?.isConnected) {
    return (
      <div role="status" className="fixed bottom-20 right-4 z-50 flex items-center gap-1.5 rounded-full border border-border bg-bg-surface px-3 py-1.5 text-xs text-text-muted shadow-md md:bottom-4 print:hidden">
        <Sparkles className="h-3 w-3" /> Checking your writing…
      </div>
    )
  }

  return null
}
