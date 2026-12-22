import { createFileRoute } from '@tanstack/react-router'
import { Decks } from '@/features/decks'

export const Route = createFileRoute('/_authenticated/decks/')({
  component: Decks,
})
