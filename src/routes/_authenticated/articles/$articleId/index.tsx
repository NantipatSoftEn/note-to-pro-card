import z from 'zod'
import { createFileRoute } from '@tanstack/react-router'
import { ReadArticlePage } from '@/features/articles/read-article'

export const Route = createFileRoute('/_authenticated/articles/$articleId/')({
  validateSearch: z.object({ chapter: z.string().optional().catch(undefined) }),
  component: ReadArticlePage,
})
