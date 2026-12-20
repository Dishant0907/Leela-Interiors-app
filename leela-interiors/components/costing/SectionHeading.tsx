import type { LucideIcon } from 'lucide-react'

interface SectionHeadingProps {
  icon: LucideIcon
  children: React.ReactNode
  // Optional right-aligned content (e.g. a section subtotal)
  aside?: React.ReactNode
}

// Card heading used by every costing form section: icon tile + title, optional aside on the right.
export function SectionHeading({ icon: Icon, children, aside }: SectionHeadingProps) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
      <div className="flex items-center gap-2.5">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-accent text-accent-foreground">
          <Icon className="h-4 w-4" />
        </span>
        <h2 className="text-sm font-semibold text-text-primary">{children}</h2>
      </div>
      {aside}
    </div>
  )
}
