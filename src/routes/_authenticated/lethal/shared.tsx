import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { SharedPuzzle } from '@/features/lethal/shared-puzzle'

export const Route = createFileRoute('/_authenticated/lethal/shared')({
  validateSearch: z.object({ puzzle: z.string().optional().catch(undefined) }),
  component: SharedPuzzle,
})
