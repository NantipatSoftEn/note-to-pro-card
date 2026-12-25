import { getRouteApi, Link } from '@tanstack/react-router'
import { ArrowLeft, ArrowRight, ExternalLink, Pencil } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Main } from '@/components/layout/main'
import { useSession } from '@/features/account/session'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { type Article, type ChapterLink } from './articles-api'
import { ArticleStatus } from './components/article-status'
import { ArticleText } from './components/article-text'
import { useArticles, useChapter } from './use-articles'

const route = getRouteApi('/_authenticated/articles/$articleId/')

export function ReadArticlePage() {
  const { articleId } = route.useParams()
  const { chapter } = route.useSearch()
  const navigate = route.useNavigate()
  return (
    <ReadArticle
      articleId={articleId}
      chapterId={chapter}
      onChapter={(id) => void navigate({ search: { chapter: id } })}
    />
  )
}

export function ReadArticle({
  articleId,
  chapterId,
  onChapter,
}: {
  articleId: string
  chapterId: string | undefined
  onChapter: (id: string) => void
}) {
  const articles = useArticles()
  const article = articles.data?.find(({ id }) => id === articleId)

  return (
    <>
      <PageHeader>
        <Button asChild variant='ghost' size='sm'>
          <Link to='/articles'>
            <ArrowLeft /> บทความ
          </Link>
        </Button>
      </PageHeader>
      <Main>
        <ArticleStatus query={articles} />
        {articles.data && !article && <p role='alert'>ไม่พบบทความนี้</p>}
        {article && (
          <Reader
            article={article}
            chapterId={chapterId}
            onChapter={onChapter}
          />
        )}
      </Main>
    </>
  )
}

function Reader({
  article,
  chapterId,
  onChapter,
}: {
  article: Article
  chapterId: string | undefined
  onChapter: (id: string) => void
}) {
  const { chapters } = article
  const isOwner = useSession((state) => state.isOwner)
  const cardData = useCards()
  // A link to a chapter that was deleted opens the first one.
  const index = Math.max(
    chapters.findIndex(({ id }) => id === chapterId),
    0
  )
  const current = chapters.at(index)
  const chapter = useChapter(current?.id)

  const open = (id: string) => {
    onChapter(id)
    window.scrollTo({ top: 0 })
  }
  const step = (target: ChapterLink | undefined, isNext: boolean) =>
    target && (
      <Button
        variant='outline'
        className={cn(
          'h-auto max-w-full py-3 whitespace-normal',
          isNext && 'ms-auto'
        )}
        onClick={() => open(target.id)}
      >
        {!isNext && <ArrowLeft />}
        {target.title}
        {isNext && <ArrowRight />}
      </Button>
    )

  return (
    <div className='gap-10 lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]'>
      <nav
        aria-label='สารบัญ'
        className='sticky top-20 hidden max-h-[calc(100svh-6rem)] self-start overflow-y-auto lg:block'
      >
        <ol className='space-y-0.5 border-s'>
          {chapters.map(({ id, title }) => (
            <li key={id}>
              <button
                type='button'
                aria-current={id === current?.id ? 'page' : undefined}
                className='-ms-px w-full border-s-2 border-transparent py-1.5 ps-4 text-start text-sm text-muted-foreground hover:text-foreground aria-[current]:border-foreground aria-[current]:font-semibold aria-[current]:text-foreground'
                onClick={() => open(id)}
              >
                {title}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <article className='max-w-3xl min-w-0 space-y-6'>
        <header className='space-y-2'>
          <div className='flex items-start justify-between gap-3'>
            <p className='text-muted-foreground'>{article.title}</p>
            {isOwner && (
              <Button asChild size='sm' variant='outline'>
                <Link
                  to='/articles/$articleId/edit'
                  params={{ articleId: article.id }}
                  search={{ chapter: current?.id }}
                >
                  <Pencil /> แก้
                </Link>
              </Button>
            )}
          </div>
          <h1 className='text-3xl font-bold tracking-tight wrap-anywhere'>
            {current?.title ?? article.title}
          </h1>
          {article.source_url && (
            <a
              href={article.source_url}
              target='_blank'
              rel='noreferrer'
              className='inline-flex items-center gap-1 text-sm text-muted-foreground underline underline-offset-4'
            >
              แปลจากต้นฉบับ <ExternalLink className='size-3.5' />
            </a>
          )}
        </header>
        {current && (
          <Select value={current.id} onValueChange={open}>
            <SelectTrigger aria-label='เลือกบท' className='w-full lg:hidden'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {chapters.map(({ id, title }) => (
                <SelectItem key={id} value={id}>
                  {title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {!current && (
          <p className='text-muted-foreground'>บทความนี้ยังไม่มีเนื้อหา</p>
        )}
        <CardDataStatus {...cardData} />
        <ArticleStatus query={chapter} />
        {chapter.data && (
          <ArticleText text={chapter.data.body} byId={cardData.byId} />
        )}
        <div className='flex flex-wrap justify-between gap-3 border-t pt-6'>
          {step(index > 0 ? chapters.at(index - 1) : undefined, false)}
          {step(chapters.at(index + 1), true)}
        </div>
      </article>
    </div>
  )
}
