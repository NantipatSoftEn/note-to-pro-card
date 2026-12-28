import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { SharedReplay } from '@/features/replays/view-replay'

export const Route = createFileRoute('/_authenticated/replays/shared')({
  validateSearch: z.object({ token: z.string().optional().catch(undefined) }),
  component: SharedReplay,
})
