'use client'

import { Plus, CookingPot, Package, Wrench, Hammer, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ItemRow, type FormItem, type MasterItemSuggestion } from './ItemRow'
import { SectionHeading } from './SectionHeading'
import { sectionDomId } from './sections'
import { SECTION_LABELS } from '@/lib/constants'
import { formatINR } from '@/lib/format'
import type { Section } from '@/types/costing'

const SECTION_ICONS: Record<Section, LucideIcon> = {
  kitchen: CookingPot,
  accessories: Package,
  hardware: Wrench,
  civil: Hammer,
}

interface ItemSectionProps {
  section: Section
  items: FormItem[]
  masterItems?: MasterItemSuggestion[]
  onAdd: () => void
  onRemove: (id: string) => void
  onChange: (id: string, field: 'description' | 'qty' | 'rate' | 'hsn_sac' | 'unit', value: string) => void
  // Highlights the card while the user is working in it
  active?: boolean
  onActivate?: () => void
}

export function ItemSection({ section, items, masterItems = [], onAdd, onRemove, onChange, active, onActivate }: ItemSectionProps) {
  const subtotal = items.reduce((sum, i) => sum + i.amount, 0)

  return (
    <section
      id={sectionDomId(section)}
      onFocusCapture={onActivate}
      className={`scroll-mt-20 rounded-xl border bg-bg-surface p-4 transition-all sm:p-5 space-y-4 ${
        active ? 'border-accent/50 shadow-md ring-2 ring-accent/10' : 'border-border shadow-sm'
      }`}
    >
      <SectionHeading
        active={active}
        icon={SECTION_ICONS[section]}
        aside={
          <span className="text-xs text-text-muted">
            {items.length > 0 && <>{items.length} {items.length === 1 ? 'item' : 'items'} · </>}
            <span className="font-semibold text-text-primary">{formatINR(subtotal)}</span>
          </span>
        }
      >
        {SECTION_LABELS[section]}
      </SectionHeading>
      {items.length > 0 && (
        <div className="space-y-2">
          <div className="hidden sm:grid grid-cols-[28px_1fr_80px_76px_60px_92px_92px_32px] gap-2 px-1">
            <span />
            <span className="text-xs text-text-muted font-medium">Description</span>
            <span className="text-xs text-text-muted font-medium text-center">HSN/SAC</span>
            <span className="text-xs text-text-muted font-medium text-center">Unit</span>
            <span className="text-xs text-text-muted font-medium text-right">Qty</span>
            <span className="text-xs text-text-muted font-medium text-right">Rate (₹)</span>
            <span className="text-xs text-text-muted font-medium text-right">Amount (₹)</span>
            <span />
          </div>
          {items.map((item, i) => (
            <ItemRow
              key={item.id}
              item={item}
              index={i}
              suggestions={masterItems}
              onChange={(field, value) => onChange(item.id, field, value)}
              onRemove={() => onRemove(item.id)}
            />
          ))}
        </div>
      )}

      <Button variant="outline" size="sm" onClick={onAdd} className="border-dashed max-sm:h-10 max-sm:w-full">
        <Plus className="h-3.5 w-3.5" />
        Add Row
      </Button>
    </section>
  )
}
