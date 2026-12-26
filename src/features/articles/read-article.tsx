import { getRouteApi, Link } from '@tanstack/react-router'
import { ArrowLeft, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Main } from '@/components/layout/main'
import { useSession } from '@/features/account/session'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { type Article } from './articles-api'
import { ArticleStatus } from './components/article-status'
import { ArticleText } from './components/article-text'
import { ChapterLayout } from './components/chapter-layout'
import { ShareArticle } from './components/share-article'
import { currentChapter, useArticles, useChapter } from './use-articles'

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
  const isOwner = useSession((state) => state.isOwner)
  const cardData = useCards()
  const current = currentChapter(article.chapters, chapterId)
  const chapter = useChapter(current?.id)

  return (
    <ChapterLayout
      article={article}
      current={current}
      onChapter={onChapter}
      actions={
        isOwner && (
          <div className='flex shrink-0 gap-2'>
            <ShareArticle articleId={article.id} />
            <Button asChild size='sm' variant='outline'>
              <Link
                to='/articles/$articleId/edit'
                params={{ articleId: article.id }}
                search={{ chapter: current?.id }}
              >
                <Pencil /> แก้
              </Link>
            </Button>
          </div>
        )
      }
    >
      <CardDataStatus {...cardData} />
      <ArticleStatus query={chapter} />
      {chapter.data && (
        <ArticleText text={chapter.data.body} byId={cardData.byId} />
      )}
    </ChapterLayout>
  )
}
