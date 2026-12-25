import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Pencil, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Main } from '@/components/layout/main'
import { useSession } from '@/features/account/session'
import { CardFace } from '@/features/cards/components/card-face'
import { PageHeader } from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { createArticle } from './articles-api'
import { ArticleStatus } from './components/article-status'
import { ARTICLES_KEY, useArticles } from './use-articles'

export function Articles() {
  const isOwner = useSession((state) => state.isOwner)
  const articles = useArticles()
  const { byId } = useCards()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const create = useMutation({
    mutationFn: () => createArticle('บทความใหม่'),
    onSuccess: async (articleId) => {
      await queryClient.invalidateQueries({ queryKey: ARTICLES_KEY })
      await navigate({ to: '/articles/$articleId/edit', params: { articleId } })
    },
    onError: () => toast.error('สร้างบทความไม่สำเร็จ ลองใหม่อีกครั้ง'),
  })

  return (
    <>
      <PageHeader />
      <Main className='space-y-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>บทความ</h1>
            <p className='text-sm text-muted-foreground'>
              ไกด์เด็คและวิธีเล่นเป็นภาษาไทย
            </p>
          </div>
          {isOwner && (
            <Button disabled={create.isPending} onClick={() => create.mutate()}>
              <Plus /> เขียนบทความ
            </Button>
          )}
        </div>
        <ArticleStatus query={articles} />
        {articles.data?.length === 0 && (
          <p className='py-12 text-center text-muted-foreground'>
            ยังไม่มีบทความ
          </p>
        )}
        <ul className='grid gap-4 lg:grid-cols-2'>
          {articles.data?.map((article) => {
            const cover = article.cover_card_id
              ? byId.get(article.cover_card_id)
              : undefined
            return (
              <li
                key={article.id}
                className='relative flex gap-4 rounded-lg border p-4 hover:bg-accent/50'
              >
                {cover && (
                  <div className='w-20 shrink-0'>
                    <CardFace card={cover} />
                  </div>
                )}
                <div className='min-w-0 flex-1 space-y-1'>
                  <h2 className='text-lg font-semibold wrap-anywhere'>
                    <Link
                      to='/articles/$articleId'
                      params={{ articleId: article.id }}
                      // The whole box opens the article.
                      className='after:absolute after:inset-0'
                    >
                      {article.title}
                    </Link>
                  </h2>
                  <p className='text-sm wrap-anywhere text-muted-foreground'>
                    {article.summary}
                  </p>
                  <p className='text-sm text-muted-foreground'>
                    {article.chapters.length} บท
                  </p>
                </div>
                {isOwner && (
                  <Button
                    asChild
                    size='icon'
                    variant='outline'
                    className='relative'
                  >
                    <Link
                      to='/articles/$articleId/edit'
                      params={{ articleId: article.id }}
                      aria-label={`แก้ ${article.title}`}
                    >
                      <Pencil />
                    </Link>
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      </Main>
    </>
  )
}
