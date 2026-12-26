import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { DeckBuilder } from '@/features/decks/deck-builder'

const deckSchema = z.object({
  /** The board to open first. */
  combo: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/decks/$deckId')({
  validateSearch: deckSchema,
  component: DeckBuilder,
})
