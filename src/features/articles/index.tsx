import { useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { FileUp, Pencil, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Main } from '@/components/layout/main'
import { useSession } from '@/features/account/session'
import { CardFace } from '@/features/cards/components/card-face'
import { PageHeader } from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { createArticle, importArticle } from './articles-api'
import { ArticleStatus } from './components/article-status'
import { parseArticleFile } from './import-file'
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
  const fileInput = useRef<HTMLInputElement>(null)
  const importFile = useMutation({
    mutationFn: async (file: File) => {
      const article = parseArticleFile(await file.text(), file.name)
      if (article.chapters.length === 0) throw new Error('The file is empty')
      return importArticle(article)
    },
    onSuccess: async (articleId) => {
      await queryClient.invalidateQueries({ queryKey: ARTICLES_KEY })
      toast.success('นำเข้าบทความแล้ว')
      await navigate({ to: '/articles/$articleId', params: { articleId } })
    },
    onError: () =>
      toast.error('นำเข้าไม่สำเร็จ ตรวจไฟล์ว่ามีเนื้อหา แล้วลองใหม่อีกครั้ง'),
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
            <div className='flex flex-wrap gap-2'>
              <input
                ref={fileInput}
                type='file'
                accept='.md,text/markdown'
                aria-label='ไฟล์บทความ'
                className='hidden'
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  // Lets the same file be picked again.
                  event.target.value = ''
                  if (file) importFile.mutate(file)
                }}
              />
              <Button
                variant='outline'
                disabled={importFile.isPending}
                onClick={() => fileInput.current?.click()}
              >
                <FileUp /> นำเข้าไฟล์
              </Button>
              <Button
                disabled={create.isPending}
                onClick={() => create.mutate()}
              >
                <Plus /> เขียนบทความ
              </Button>
            </div>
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
