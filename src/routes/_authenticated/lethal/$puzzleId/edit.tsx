import { createFileRoute } from '@tanstack/react-router'
import { EditPuzzle } from '@/features/lethal/edit-puzzle'

export const Route = createFileRoute('/_authenticated/lethal/$puzzleId/edit')({
  component: EditPuzzle,
})
