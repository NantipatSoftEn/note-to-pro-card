import { createFileRoute } from '@tanstack/react-router'
import { Lethal } from '@/features/lethal'

export const Route = createFileRoute('/_authenticated/lethal/')({
  component: Lethal,
})
