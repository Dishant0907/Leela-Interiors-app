import type { LucideIcon } from 'lucide-react'

interface SectionHeadingProps {
  icon: LucideIcon
  children: React.ReactNode
  // Optional right-aligned content (e.g. a section subtotal)
  aside?: React.ReactNode
  // True while the user is working in this card: dark icon tile + "Editing" pill
  active?: boolean
}

// Card heading used by every costing form section: icon tile + title, optional aside on the right.
export function SectionHeading({ icon: Icon, children, aside, active }: SectionHeadingProps) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
      <div className="flex items-center gap-2.5">
        <span
          className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors ${
            active ? 'bg-accent text-accent-foreground' : 'bg-bg-base text-text-muted'
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <h2 className="text-sm font-semibold text-text-primary">{children}</h2>
        {active && (
          <span className="flex items-center gap-1.5 rounded-full bg-status-paid/10 px-2 py-0.5 text-[11px] font-medium text-status-paid">
            <span className="h-1.5 w-1.5 rounded-full bg-status-paid" />
            Editing
          </span>
        )}
      </div>
      {aside}
    </div>
  )
}
