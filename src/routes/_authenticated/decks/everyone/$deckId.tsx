import { createFileRoute } from '@tanstack/react-router'
import { SharedDeckBuilder } from '@/features/decks/shared-deck-builder'

export const Route = createFileRoute('/_authenticated/decks/everyone/$deckId')({
  component: SharedDeckBuilder,
})
