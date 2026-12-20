import type { Section } from '@/types/costing'

// Every block of the costing form that can be "the thing the user is working on".
// The form highlights the active card; the live preview highlights the matching part of the document.
export type FormSectionId = 'client' | 'colour' | Section | 'charges' | 'notes'

export const FORM_SECTIONS: { id: FormSectionId; label: string; short: string }[] = [
  { id: 'client', label: 'Client Details', short: 'Client' },
  { id: 'colour', label: 'Colour Specification', short: 'Colour' },
  { id: 'kitchen', label: 'Kitchen Cabinet Work', short: 'Kitchen' },
  { id: 'accessories', label: 'Accessories', short: 'Accessories' },
  { id: 'hardware', label: 'Hardware', short: 'Hardware' },
  { id: 'civil', label: 'Civil Work', short: 'Civil' },
  { id: 'charges', label: 'Additional Charges & GST', short: 'Charges' },
  { id: 'notes', label: 'Notes / Terms', short: 'Notes' },
]

export const FORM_SECTION_LABELS = Object.fromEntries(FORM_SECTIONS.map(s => [s.id, s.label])) as Record<FormSectionId, string>

// DOM id of a form card, used by the section nav to scroll to it
export const sectionDomId = (id: FormSectionId) => `sec-${id}`
