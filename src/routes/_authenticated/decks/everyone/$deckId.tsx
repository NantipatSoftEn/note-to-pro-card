import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { SharedDeckBuilder } from '@/features/decks/shared-deck-builder'

const deckSchema = z.object({
  /** The board to open first. */
  combo: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/decks/everyone/$deckId')({
  validateSearch: deckSchema,
  component: SharedDeckBuilder,
})
