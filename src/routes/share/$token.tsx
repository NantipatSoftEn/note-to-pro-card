import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { SharedArticlePage } from '@/features/articles/shared-article'

export const Route = createFileRoute('/share/$token')({
  validateSearch: z.object({ chapter: z.string().optional().catch(undefined) }),
  component: SharedArticlePage,
})
