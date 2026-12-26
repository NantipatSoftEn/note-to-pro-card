import { type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ExternalLink, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { type ChapterLink } from '../articles-api'

type LayoutChapter = ChapterLink & {
  /** False when the reader sees its title only. */
  open?: boolean
}

const lock = (chapter: LayoutChapter) =>
  chapter.open === false && (
    <Lock
      aria-label='สำหรับสมาชิก'
      className='ms-1.5 inline size-3.5 align-[-0.125em]'
    />
  )

/** One chapter with the table of contents and the way to the ones beside it. */
export function ChapterLayout({
  article,
  current,
  onChapter,
  actions,
  children,
}: {
  article: { title: string; source_url: string; chapters: LayoutChapter[] }
  current: LayoutChapter | undefined
  onChapter: (id: string) => void
  /** Buttons beside the title of the article. */
  actions?: ReactNode
  /** The text of the chapter. */
  children: ReactNode
}) {
  const { chapters } = article
  const index = chapters.findIndex(({ id }) => id === current?.id)

  const open = (id: string) => {
    onChapter(id)
    window.scrollTo({ top: 0 })
  }
  const step = (target: LayoutChapter | undefined, isNext: boolean) =>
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
          {chapters.map((chapter) => (
            <li key={chapter.id}>
              <button
                type='button'
                aria-current={chapter.id === current?.id ? 'page' : undefined}
                className='-ms-px w-full border-s-2 border-transparent py-1.5 ps-4 text-start text-sm text-muted-foreground hover:text-foreground aria-[current]:border-foreground aria-[current]:font-semibold aria-[current]:text-foreground'
                onClick={() => open(chapter.id)}
              >
                {chapter.title}
                {lock(chapter)}
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <article className='max-w-3xl min-w-0 space-y-6'>
        <header className='space-y-2'>
          <div className='flex items-start justify-between gap-3'>
            <p className='text-muted-foreground'>{article.title}</p>
            {actions}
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
              {chapters.map((chapter) => (
                <SelectItem key={chapter.id} value={chapter.id}>
                  {chapter.title}
                  {lock(chapter)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {!current && (
          <p className='text-muted-foreground'>บทความนี้ยังไม่มีเนื้อหา</p>
        )}
        {children}
        <div className='flex flex-wrap justify-between gap-3 border-t pt-6'>
          {step(index > 0 ? chapters.at(index - 1) : undefined, false)}
          {step(chapters.at(index + 1), true)}
        </div>
      </article>
    </div>
  )
}
