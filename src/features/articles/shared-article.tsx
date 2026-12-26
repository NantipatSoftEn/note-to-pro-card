import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Main } from '@/components/layout/main'
import { ThemeSwitch } from '@/components/theme-switch'
import { catalogCard } from '@/features/cards/data/card'
import { fetchEffects } from '@/features/cards/data/card-api'
import {
  fetchSharedArticle,
  fetchSharedChapter,
  type SharedArticle as Article,
} from './articles-api'
import { ArticleStatus } from './components/article-status'
import { ArticleText } from './components/article-text'
import { ChapterLayout } from './components/chapter-layout'
import { currentChapter } from './use-articles'

const route = getRouteApi('/share/$token')

export function SharedArticlePage() {
  const { token } = route.useParams()
  const { chapter } = route.useSearch()
  const navigate = route.useNavigate()
  return (
    <SharedArticle
      token={token}
      chapterId={chapter}
      onChapter={(id) => void navigate({ search: { chapter: id } })}
    />
  )
}

type Place = {
  token: string
  chapterId: string | undefined
  onChapter: (id: string) => void
}

/** An article opened by its link, for people without an account. */
export function SharedArticle({ token, ...place }: Place) {
  const article = useQuery({
    queryKey: ['shared-article', token],
    queryFn: () => fetchSharedArticle(token),
  })

  return (
    <>
      {/* The server sends the same in a header; this covers other hosts. */}
      <meta name='robots' content='noindex' />
      <header className='sticky top-0 z-50 flex h-16 items-center justify-between gap-3 border-b bg-background px-4'>
        <Link to='/' className='font-bold tracking-tight'>
          Note to Pro Card
        </Link>
        <ThemeSwitch />
      </header>
      <Main className='mx-auto w-full max-w-7xl'>
        <ArticleStatus query={article} />
        {article.data === null && (
          <p role='alert'>ลิงก์นี้ใช้ไม่ได้ หรือเจ้าของหยุดแชร์แล้ว</p>
        )}
        {article.data && (
          <SharedReader token={token} article={article.data} {...place} />
        )}
      </Main>
    </>
  )
}

function SharedReader({
  token,
  article,
  chapterId,
  onChapter,
}: Place & { article: Article }) {
  const current = currentChapter(article.chapters, chapterId)
  const chapter = useQuery({
    queryKey: ['shared-chapter', token, current?.id],
    queryFn: () => fetchSharedChapter(token, current?.id ?? ''),
    enabled: current?.open === true,
  })
  const effects = useQuery({
    queryKey: ['card-effects'],
    queryFn: fetchEffects,
    staleTime: Infinity,
    gcTime: Infinity,
  })
  const rows = chapter.data?.cards
  const texts = effects.data
  const byId = useMemo(
    () =>
      new Map(
        (rows ?? []).map((row) => [row.id, catalogCard(row, texts?.[row.id])])
      ),
    [rows, texts]
  )

  return (
    <ChapterLayout article={article} current={current} onChapter={onChapter}>
      {current?.open === false ? (
        <div className='space-y-4 rounded-lg border p-6 text-center'>
          <Lock className='mx-auto size-6 text-muted-foreground' />
          <p>บทนี้เปิดให้อ่านเฉพาะสมาชิก</p>
          <Button asChild>
            <Link
              to='/articles/$articleId'
              params={{ articleId: article.id }}
              search={{ chapter: current.id }}
            >
              เข้าสู่ระบบเพื่ออ่านต่อ
            </Link>
          </Button>
        </div>
      ) : (
        <>
          <ArticleStatus query={chapter} />
          {chapter.data === null && (
            <p role='alert'>บทนี้ไม่ได้แชร์แล้ว โหลดหน้านี้ใหม่อีกครั้ง</p>
          )}
          {chapter.data && <ArticleText text={chapter.data.body} byId={byId} />}
        </>
      )}
    </ChapterLayout>
  )
}
