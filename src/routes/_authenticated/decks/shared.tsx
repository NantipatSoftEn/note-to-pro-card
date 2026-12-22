import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { SharedDeck } from '@/features/decks/shared-deck'

const sharedDeckSchema = z.object({
  name: z.string().max(200).optional().catch(undefined),
  leader: z.string().optional().catch(undefined),
  cards: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/_authenticated/decks/shared')({
  validateSearch: sharedDeckSchema,
  component: SharedDeck,
})
