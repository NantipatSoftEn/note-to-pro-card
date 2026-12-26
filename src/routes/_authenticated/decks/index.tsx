import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { Decks } from '@/features/decks'

const decksSchema = z.object({
  /** Missing for the decks of all members. */
  tab: z.literal('private').optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/decks/')({
  validateSearch: decksSchema,
  component: Decks,
})
