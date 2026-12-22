import { createFileRoute } from '@tanstack/react-router'
import { DeckBuilder } from '@/features/decks/deck-builder'

export const Route = createFileRoute('/_authenticated/decks/$deckId')({
  component: DeckBuilder,
})
