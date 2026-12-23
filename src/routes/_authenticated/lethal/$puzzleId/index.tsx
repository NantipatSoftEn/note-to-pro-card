import { createFileRoute } from '@tanstack/react-router'
import { PlayPuzzle } from '@/features/lethal/play-puzzle'

export const Route = createFileRoute('/_authenticated/lethal/$puzzleId/')({
  component: PlayPuzzle,
})
