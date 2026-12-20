import { z } from 'zod'

export const PROOFREAD_MAX_CHARS = 2000

export const proofreadRequestSchema = z.object({
  text: z.string().trim().min(1).max(PROOFREAD_MAX_CHARS),
})

export const suggestionSchema = z.object({
  original: z.string().describe('Exact text copied from the input that should change'),
  replacement: z.string().describe('The corrected text'),
  reason: z.string().describe('Under 12 words, plain language'),
  kind: z.enum(['spelling', 'grammar', 'clarity']),
})

export const proofreadResultSchema = z.object({
  suggestions: z.array(suggestionSchema),
})

export type Suggestion = z.infer<typeof suggestionSchema>
