import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { EditArticlePage } from '@/features/articles/edit-article'

export const Route = createFileRoute(
  '/_authenticated/articles/$articleId/edit'
)({
  validateSearch: z.object({ chapter: z.string().optional().catch(undefined) }),
  component: EditArticlePage,
})
