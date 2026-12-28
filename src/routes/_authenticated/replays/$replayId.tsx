import { createFileRoute } from '@tanstack/react-router'
import { ViewReplay } from '@/features/replays/view-replay'

export const Route = createFileRoute('/_authenticated/replays/$replayId')({
  component: ViewReplay,
})
