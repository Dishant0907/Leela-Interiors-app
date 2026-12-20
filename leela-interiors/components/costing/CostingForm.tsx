'use client'

import { useReducer, useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Check, UserRound, Palette, IndianRupee, StickyNote } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ItemSection } from './ItemSection'
import { TotalsStrip } from './TotalsStrip'
import { SectionHeading } from './SectionHeading'
import { FORM_SECTIONS, sectionDomId, type FormSectionId } from './sections'
import { type FormItem, type MasterItemSuggestion } from './ItemRow'
import { calculateTotals } from '@/lib/costing'
import { GST_RATE, SECTIONS, DEFAULT_UNIT, GST_STATE_CODES } from '@/lib/constants'
import type { Section, CostingFormState, LineItem, TransactionType } from '@/types/costing'
import { useAutocorrect } from '@/lib/useAutocorrect'

// ── Local form state (qty/rate as strings for controlled inputs) ───────────────

type ClientSuggestion = {
  id: string
  name: string
  phone: string | null
  address: string | null
  reference: string | null
}

function todayISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

type FormState = {
  clientId: string
  costingDate: string
  clientName: string
  clientPhone: string
  clientAddress: string
  clientReference: string
  clientGstin: string
  placeOfSupplyCode: string
  shutterTop: string
  shutterBase: string
  cabinetColor: string
  sections: Record<Section, FormItem[]>
  freight: string
  gstRate: string
  transactionType: TransactionType
  notes: string
}

type StringField =
  | 'costingDate'
  | 'clientName' | 'clientPhone' | 'clientAddress' | 'clientReference' | 'clientGstin'
  | 'placeOfSupplyCode'
  | 'shutterTop' | 'shutterBase' | 'cabinetColor'
  | 'freight' | 'gstRate' | 'notes'

type Action =
  | { type: 'SET_FIELD'; field: StringField; value: string }
  | { type: 'SET_TRANSACTION_TYPE'; value: TransactionType }
  | { type: 'SET_CLIENT'; client: ClientSuggestion }
  | { type: 'CLEAR_CLIENT_ID' }
  | { type: 'ADD_ROW'; section: Section }
  | { type: 'REMOVE_ROW'; section: Section; id: string }
  | { type: 'UPDATE_ROW'; section: Section; id: string; field: 'description' | 'qty' | 'rate' | 'hsn_sac' | 'unit'; value: string }

function makeItem(): FormItem {
  return { id: crypto.randomUUID(), description: '', hsn_sac: '', unit: DEFAULT_UNIT, qty: '', rate: '', amount: 0 }
}

function reducer(state: FormState, action: Action): FormState {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value }
    case 'SET_TRANSACTION_TYPE':
      return { ...state, transactionType: action.value }
    case 'SET_CLIENT':
      return {
        ...state,
        clientId: action.client.id,
        clientName: action.client.name,
        clientPhone: action.client.phone ?? '',
        clientAddress: action.client.address ?? '',
        clientReference: action.client.reference ?? '',
      }
    case 'CLEAR_CLIENT_ID':
      return { ...state, clientId: '' }
    case 'ADD_ROW':
      return {
        ...state,
        sections: {
          ...state.sections,
          [action.section]: [...state.sections[action.section], makeItem()],
        },
      }
    case 'REMOVE_ROW':
      return {
        ...state,
        sections: {
          ...state.sections,
          [action.section]: state.sections[action.section].filter(r => r.id !== action.id),
        },
      }
    case 'UPDATE_ROW':
      return {
        ...state,
        sections: {
          ...state.sections,
          [action.section]: state.sections[action.section].map(r => {
            if (r.id !== action.id) return r
            const updated = { ...r, [action.field]: action.value }
            if (action.field === 'qty' || action.field === 'rate') {
              const qty = parseFloat(action.field === 'qty' ? action.value : r.qty) || 0
              const rate = parseFloat(action.field === 'rate' ? action.value : r.rate) || 0
              updated.amount = Math.round(qty * rate * 100) / 100
            }
            return updated
          }),
        },
      }
  }
}

const INITIAL: FormState = {
  clientId: '',
  costingDate: todayISO(),
  clientName: '',
  clientPhone: '',
  clientAddress: '',
  clientReference: '',
  clientGstin: '',
  placeOfSupplyCode: '',
  shutterTop: '',
  shutterBase: '',
  cabinetColor: '',
  sections: { kitchen: [], accessories: [], hardware: [], civil: [] },
  freight: '',
  gstRate: String(GST_RATE),
  transactionType: 'intra',
  notes: '',
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function fromApiState(state: CostingFormState): FormState {
  const toFormItem = (i: LineItem): FormItem => ({
    id: i.id,
    description: i.description,
    hsn_sac: i.hsn_sac ?? '',
    unit: i.unit || DEFAULT_UNIT,
    qty: i.qty === 0 ? '' : String(i.qty),
    rate: i.rate === 0 ? '' : String(i.rate),
    amount: i.amount,
  })
  return {
    clientId: state.clientId ?? '',
    costingDate: state.costingDate || todayISO(),
    clientName: state.clientName,
    clientPhone: state.clientPhone,
    clientAddress: state.clientAddress,
    clientReference: state.clientReference,
    clientGstin: state.clientGstin ?? '',
    placeOfSupplyCode: state.placeOfSupplyCode ?? '',
    shutterTop: state.shutterTop,
    shutterBase: state.shutterBase,
    cabinetColor: state.cabinetColor,
    sections: {
      kitchen: state.sections.kitchen.map(toFormItem),
      accessories: state.sections.accessories.map(toFormItem),
      hardware: state.sections.hardware.map(toFormItem),
      civil: state.sections.civil.map(toFormItem),
    },
    freight: state.freight === 0 ? '' : String(state.freight),
    gstRate: String(state.gstRate),
    transactionType: state.transactionType ?? 'intra',
    notes: state.notes,
  }
}

function toLineItem(item: FormItem): LineItem {
  return {
    id: item.id,
    description: item.description,
    hsn_sac: item.hsn_sac || undefined,
    unit: item.unit || DEFAULT_UNIT,
    qty: parseFloat(item.qty) || 0,
    rate: parseFloat(item.rate) || 0,
    amount: item.amount,
  }
}

function toApiState(state: FormState): CostingFormState {
  return {
    clientId: state.clientId || undefined,
    costingDate: state.costingDate || todayISO(),
    clientName: state.clientName,
    clientPhone: state.clientPhone,
    clientAddress: state.clientAddress,
    clientReference: state.clientReference,
    clientGstin: state.clientGstin || undefined,
    placeOfSupplyCode: state.placeOfSupplyCode || undefined,
    shutterTop: state.shutterTop,
    shutterBase: state.shutterBase,
    cabinetColor: state.cabinetColor,
    sections: {
      kitchen: state.sections.kitchen.map(toLineItem),
      accessories: state.sections.accessories.map(toLineItem),
      hardware: state.sections.hardware.map(toLineItem),
      civil: state.sections.civil.map(toLineItem),
    },
    freight: parseFloat(state.freight) || 0,
    gstRate: parseFloat(state.gstRate) || GST_RATE,
    transactionType: state.transactionType,
    notes: state.notes,
  }
}

// ── Component ──────────────────────────────────────────────────────────────────

interface CostingFormProps {
  onUpdate?: (state: CostingFormState) => void
  initialState?: CostingFormState
  costingId?: string
  // Reports which card the user is working in, so the live preview can highlight the matching part
  onActiveSectionChange?: (id: FormSectionId | null) => void
}

export function CostingForm({ onUpdate, initialState, costingId, onActiveSectionChange }: CostingFormProps = {}) {
  const router = useRouter()
  const [state, dispatch] = useReducer(reducer, initialState ? fromApiState(initialState) : INITIAL)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [masterItems, setMasterItems] = useState<MasterItemSuggestion[]>([])
  const fetchedRef = useRef(false)

  const setField = useCallback((field: StringField) => (v: string) =>
    dispatch({ type: 'SET_FIELD', field, value: v }), [])

  const addressAC = useAutocorrect(setField('clientAddress'))
  const referenceAC = useAutocorrect(setField('clientReference'))
  const shutterTopAC = useAutocorrect(setField('shutterTop'))
  const shutterBaseAC = useAutocorrect(setField('shutterBase'))
  const cabinetColorAC = useAutocorrect(setField('cabinetColor'))
  const notesAC = useAutocorrect(setField('notes'))

  const allCorrections = [
    ...addressAC.lastCorrections,
    ...referenceAC.lastCorrections,
    ...shutterTopAC.lastCorrections,
    ...shutterBaseAC.lastCorrections,
    ...cabinetColorAC.lastCorrections,
    ...notesAC.lastCorrections,
  ]

  // Client autocomplete
  const [clientSuggestions, setClientSuggestions] = useState<ClientSuggestion[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const clientSearchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clientWrapperRef = useRef<HTMLDivElement>(null)

  const searchClients = useCallback((q: string) => {
    if (clientSearchTimeout.current) clearTimeout(clientSearchTimeout.current)
    if (!q.trim()) { setClientSuggestions([]); setShowSuggestions(false); return }
    clientSearchTimeout.current = setTimeout(() => {
      fetch(`/api/clients?q=${encodeURIComponent(q)}`)
        .then(r => r.json())
        .then(json => {
          if (Array.isArray(json.data)) {
            setClientSuggestions(json.data)
            setShowSuggestions(json.data.length > 0)
          }
        })
        .catch(() => {})
    }, 200)
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (clientWrapperRef.current && !clientWrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (fetchedRef.current) return
    fetchedRef.current = true
    fetch('/api/items')
      .then(r => r.json())
      .then(json => { if (Array.isArray(json.data)) setMasterItems(json.data) })
      .catch(() => {})
  }, [])

  const apiState = toApiState(state)
  const totals = calculateTotals(apiState)

  // Lift current state to parent for live preview
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    onUpdate && onUpdate(toApiState(state))
  // onUpdate is a stable setState setter from parent — safe to omit from deps
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])

  // ── Saving ────────────────────────────────────────────────────────────────
  // Manual saves (button, Ctrl+S) and autosaves share one persist() path. The first save of a
  // new costing POSTs and remembers the new id; every later save PUTs to that same record.
  const savedIdRef = useRef<string | null>(costingId ?? null)
  // JSON of the last state known to be on the server (null = nothing saved yet)
  const lastSavedRef = useRef<string | null>(costingId ? JSON.stringify(toApiState(state)) : null)
  // Saves run one at a time so an autosave can never race a manual save into a duplicate POST
  const queueRef = useRef<Promise<unknown>>(Promise.resolve())
  const [autoSavedAt, setAutoSavedAt] = useState<Date | null>(null)
  const [autoSaveFailed, setAutoSaveFailed] = useState(false)

  async function persist(body: CostingFormState): Promise<string> {
    const existingId = savedIdRef.current
    const res = await fetch(existingId ? `/api/costings/${existingId}` : '/api/costings', {
      method: existingId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? 'Save failed')
    const id: string = existingId ?? json.data.id
    if (!existingId) {
      savedIdRef.current = id
      // Point the URL at the edit page so a reload doesn't start a blank (duplicate) costing
      window.history.replaceState(null, '', `/costings/${id}/edit`)
    }
    lastSavedRef.current = JSON.stringify(body)
    return id
  }

  function enqueueSave(body: CostingFormState): Promise<string> {
    const run = queueRef.current.then(() => persist(body))
    queueRef.current = run.catch(() => {})
    return run
  }

  async function handleSave() {
    setSaving(true)
    setError(null)
    try {
      const id = await enqueueSave(apiState)
      router.push(`/costings/${id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed')
      setSaving(false)
    }
  }

  // Autosave every 30s while there are unsaved changes. Refs keep the timer pointing at fresh state.
  const AUTOSAVE_MS = 30_000
  const latestStateRef = useRef(apiState)
  const autosavingRef = useRef(false)
  const saveRef = useRef(handleSave)
  const enqueueSaveRef = useRef(enqueueSave)
  const savingRef = useRef(false)
  useEffect(() => {
    latestStateRef.current = apiState
    saveRef.current = handleSave
    enqueueSaveRef.current = enqueueSave
    savingRef.current = saving
  })
  useEffect(() => {
    const timer = setInterval(async () => {
      if (savingRef.current || autosavingRef.current) return
      const body = latestStateRef.current
      if (!body.clientName.trim()) return // don't create a nameless record
      if (JSON.stringify(body) === lastSavedRef.current) return // nothing changed
      autosavingRef.current = true
      try {
        await enqueueSaveRef.current(body)
        setAutoSavedAt(new Date())
        setAutoSaveFailed(false)
      } catch {
        setAutoSaveFailed(true)
      } finally {
        autosavingRef.current = false
      }
    }, AUTOSAVE_MS)
    return () => clearInterval(timer)
  }, [])

  // Ctrl/Cmd+S saves. The ref keeps the handler pointing at the latest handleSave() (fresh state).
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (!savingRef.current) void saveRef.current()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // ── "What am I working on" ────────────────────────────────────────────────
  const [activeSection, setActiveSection] = useState<FormSectionId | null>(null)

  function activate(id: FormSectionId) {
    if (id === activeSection) return
    setActiveSection(id)
    onActiveSectionChange?.(id)
  }

  // Props for each plain (non-item) card: DOM id for the nav, focus tracking, active styling
  const cardProps = (id: FormSectionId) => ({
    id: sectionDomId(id),
    onFocusCapture: () => activate(id),
    className: `${CARD} scroll-mt-20 transition-all ${
      activeSection === id ? 'border-accent/50 shadow-md ring-2 ring-accent/10' : 'border-border shadow-sm'
    }`,
  })

  function jumpTo(id: FormSectionId) {
    activate(id)
    document.getElementById(sectionDomId(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div>
      {/* Page header — pinned full-width bar while the form scrolls on desktop */}
      <div className="lg:sticky lg:top-0 lg:z-20 lg:border-b lg:border-border lg:bg-bg-base/90 lg:backdrop-blur">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 pt-4 sm:px-6 sm:pt-6 lg:py-3">
        <h1 className="text-xl sm:text-2xl font-semibold text-text-primary">{costingId ? 'Edit Costing' : 'New Costing'}</h1>
        <div className="flex items-center gap-3">
          {error && <span className="text-sm text-destructive">{error}</span>}
          {!error && autoSaveFailed && (
            <span className="text-xs text-destructive">Autosave failed — will retry</span>
          )}
          {!error && !autoSaveFailed && autoSavedAt && (
            <span className="flex items-center gap-1 text-xs text-text-muted">
              <Check className="h-3.5 w-3.5 text-status-paid" />
              Autosaved {autoSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4" />
            {saving ? 'Saving…' : 'Save'}
            <kbd className="ml-1 hidden rounded bg-white/15 px-1.5 text-[10px] font-medium lg:inline">Ctrl S</kbd>
          </Button>
        </div>
      </div>

      {/* Section nav: shows where you are, click to jump (desktop only — the pinned bar is lg+) */}
      <nav aria-label="Costing sections" className="mx-auto hidden max-w-3xl gap-1.5 overflow-x-auto px-4 pb-3 sm:px-6 lg:flex">
        {FORM_SECTIONS.map(s => (
          <button
            key={s.id}
            type="button"
            onClick={() => jumpTo(s.id)}
            aria-current={activeSection === s.id ? 'true' : undefined}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              activeSection === s.id
                ? 'bg-accent text-accent-foreground'
                : 'bg-bg-surface text-text-muted ring-1 ring-border hover:text-text-primary'
            }`}
          >
            {s.short}
          </button>
        ))}
      </nav>
      </div>

      <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
      {/* Autocorrect notice */}
      {allCorrections.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
          <span>✏️ Auto-corrected:</span>
          {allCorrections.map((c, i) => (
            <span key={i} className="font-medium">&ldquo;{c.original}&rdquo; → &ldquo;{c.corrected}&rdquo;</span>
          ))}
        </div>
      )}

      {/* Client details */}
      <section {...cardProps('client')}>
        <SectionHeading icon={UserRound} active={activeSection === 'client'}>Client Details</SectionHeading>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Costing Date" htmlFor="costingDate">
            <Input
              id="costingDate"
              type="date"
              value={state.costingDate}
              onChange={e => dispatch({ type: 'SET_FIELD', field: 'costingDate', value: e.target.value })}
            />
          </Field>
          <Field label="Name" htmlFor="clientName">
            <div ref={clientWrapperRef} className="relative">
              <Input
                id="clientName"
                placeholder="Client name"
                value={state.clientName}
                autoComplete="off"
                spellCheck
                onChange={e => {
                  dispatch({ type: 'SET_FIELD', field: 'clientName', value: e.target.value })
                  dispatch({ type: 'CLEAR_CLIENT_ID' })
                  searchClients(e.target.value)
                }}
                onFocus={() => { if (clientSuggestions.length > 0) setShowSuggestions(true) }}
              />
              {showSuggestions && (
                <ul className="absolute z-50 mt-1 w-full rounded-lg border border-border bg-white shadow-md text-sm overflow-hidden">
                  {clientSuggestions.map(c => (
                    <li
                      key={c.id}
                      className="px-3 py-2 cursor-pointer hover:bg-bg-surface transition-colors"
                      onMouseDown={e => {
                        e.preventDefault()
                        dispatch({ type: 'SET_CLIENT', client: c })
                        setShowSuggestions(false)
                        setClientSuggestions([])
                      }}
                    >
                      <span className="font-medium text-text-primary">{c.name}</span>
                      {c.phone && <span className="ml-2 text-text-muted">{c.phone}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Field>
          <Field label="Phone" htmlFor="clientPhone">
            <Input
              id="clientPhone"
              placeholder="+91 98765 43210"
              value={state.clientPhone}
              spellCheck={false}
              onChange={e => dispatch({ type: 'SET_FIELD', field: 'clientPhone', value: e.target.value })}
            />
          </Field>
          <Field label="Address" htmlFor="clientAddress">
            <Input
              id="clientAddress"
              placeholder="Full address"
              value={state.clientAddress}
              spellCheck
              onChange={e => dispatch({ type: 'SET_FIELD', field: 'clientAddress', value: e.target.value })}
              onBlur={addressAC.onBlurWithCorrect}
            />
          </Field>
          <Field label="Reference" htmlFor="clientReference">
            <Input
              id="clientReference"
              placeholder="How did they find you?"
              value={state.clientReference}
              spellCheck
              onChange={e => dispatch({ type: 'SET_FIELD', field: 'clientReference', value: e.target.value })}
              onBlur={referenceAC.onBlurWithCorrect}
            />
          </Field>
          <Field label="Client GSTIN (optional — B2B)" htmlFor="clientGstin">
            <Input
              id="clientGstin"
              placeholder="27AAAPL2345C1Z5"
              value={state.clientGstin}
              spellCheck={false}
              maxLength={15}
              className="font-mono tracking-wider"
              onChange={e => dispatch({ type: 'SET_FIELD', field: 'clientGstin', value: e.target.value.toUpperCase() })}
            />
          </Field>
          <Field label="Place of Supply (delivery state)" htmlFor="placeOfSupplyCode">
            <select
              id="placeOfSupplyCode"
              value={state.placeOfSupplyCode}
              onChange={e => dispatch({ type: 'SET_FIELD', field: 'placeOfSupplyCode', value: e.target.value })}
              className="h-8 max-sm:h-10 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
            >
              <option value="">Default (business state)</option>
              {Object.entries(GST_STATE_CODES).sort(([a], [b]) => Number(a) - Number(b)).map(([code, name]) => (
                <option key={code} value={code}>{code} — {name}</option>
              ))}
            </select>
          </Field>
        </div>
      </section>

      {/* Colour specification */}
      <section {...cardProps('colour')}>
        <SectionHeading icon={Palette} active={activeSection === 'colour'}>Colour Specification</SectionHeading>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Top Shutter" htmlFor="shutterTop">
            <Input
              id="shutterTop"
              placeholder="e.g. Ivory"
              value={state.shutterTop}
              spellCheck
              onChange={e => dispatch({ type: 'SET_FIELD', field: 'shutterTop', value: e.target.value })}
              onBlur={shutterTopAC.onBlurWithCorrect}
            />
          </Field>
          <Field label="Base Shutter" htmlFor="shutterBase">
            <Input
              id="shutterBase"
              placeholder="e.g. White"
              value={state.shutterBase}
              spellCheck
              onChange={e => dispatch({ type: 'SET_FIELD', field: 'shutterBase', value: e.target.value })}
              onBlur={shutterBaseAC.onBlurWithCorrect}
            />
          </Field>
          <Field label="Cabinet" htmlFor="cabinetColor">
            <Input
              id="cabinetColor"
              placeholder="e.g. Sand"
              value={state.cabinetColor}
              spellCheck
              onChange={e => dispatch({ type: 'SET_FIELD', field: 'cabinetColor', value: e.target.value })}
              onBlur={cabinetColorAC.onBlurWithCorrect}
            />
          </Field>
        </div>
      </section>

      {/* Item sections */}
      {SECTIONS.map(section => (
        <ItemSection
          key={section}
          section={section}
          items={state.sections[section]}
          active={activeSection === section}
          onActivate={() => activate(section)}
          masterItems={masterItems.filter(i => i.section === section)}
          onAdd={() => dispatch({ type: 'ADD_ROW', section })}
          onRemove={id => dispatch({ type: 'REMOVE_ROW', section, id })}
          onChange={(id, field, value) => dispatch({ type: 'UPDATE_ROW', section, id, field, value })}
        />
      ))}

      {/* Additional charges */}
      <section {...cardProps('charges')}>
        <SectionHeading icon={IndianRupee} active={activeSection === 'charges'}>Additional Charges &amp; GST</SectionHeading>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Freight & Fitting (₹)" htmlFor="freight">
            <Input
              id="freight"
              type="number"
              min="0"
              step="any"
              placeholder="0"
              value={state.freight}
              onChange={e => dispatch({ type: 'SET_FIELD', field: 'freight', value: e.target.value })}
            />
          </Field>
          <Field label="GST Rate — on Kitchen Work only (%)" htmlFor="gstRate">
            <Input
              id="gstRate"
              type="number"
              min="0"
              max="100"
              step="any"
              placeholder="18"
              value={state.gstRate}
              onChange={e => dispatch({ type: 'SET_FIELD', field: 'gstRate', value: e.target.value })}
            />
          </Field>
        </div>

        {/* Transaction type toggle */}
        <div>
          <p className="text-xs font-medium text-text-muted mb-2">Transaction Type</p>
          <div className="flex flex-wrap gap-3">
            {(['intra', 'inter'] as TransactionType[]).map(type => (
              <label
                key={type}
                className={`flex items-center gap-2 px-4 py-2.5 sm:py-2 rounded-lg border cursor-pointer text-sm transition-colors ${
                  state.transactionType === type
                    ? 'border-ring bg-ring/10 text-text-primary font-medium'
                    : 'border-border text-text-muted hover:bg-accent/5'
                }`}
              >
                <input
                  type="radio"
                  name="transactionType"
                  value={type}
                  checked={state.transactionType === type}
                  onChange={() => dispatch({ type: 'SET_TRANSACTION_TYPE', value: type })}
                  className="sr-only"
                />
                {type === 'intra' ? 'Intra-state (CGST + SGST)' : 'Inter-state (IGST)'}
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* Notes / Terms */}
      <section {...cardProps('notes')}>
        <SectionHeading icon={StickyNote} active={activeSection === 'notes'}>Notes / Terms</SectionHeading>
        <textarea
          className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 resize-y min-h-40 transition-colors"
          value={state.notes}
          spellCheck
          onChange={e => dispatch({ type: 'SET_FIELD', field: 'notes', value: e.target.value })}
          onBlur={notesAC.onBlurWithCorrect}
        />
      </section>

      {/* Totals summary */}
      <TotalsStrip totals={totals} gstRate={apiState.gstRate} freight={apiState.freight} transactionType={apiState.transactionType} />

      {/* Bottom save */}
      <div className="flex justify-end pb-6">
        <Button onClick={handleSave} disabled={saving} size="lg" className="max-sm:h-11 max-sm:w-full">
          <Save className="h-4 w-4" />
          {saving ? 'Saving…' : 'Save Costing'}
        </Button>
      </div>
      </div>
    </div>
  )
}

// ── Small helpers ──────────────────────────────────────────────────────────────

const CARD = 'rounded-xl bg-bg-surface border p-4 sm:p-5 space-y-4'

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  )
}
