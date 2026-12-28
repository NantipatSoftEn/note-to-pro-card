import { createFileRoute } from '@tanstack/react-router'
import { Replays } from '@/features/replays'

export const Route = createFileRoute('/_authenticated/replays/')({
  component: Replays,
})
