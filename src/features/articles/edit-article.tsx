import { type FormEvent, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link, useBlocker } from '@tanstack/react-router'
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { useSession } from '@/features/account/session'
import { PageHeader } from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import {
  type Article,
  type ArticleDetails,
  type Chapter,
  createChapter,
  deleteArticle,
  deleteChapter,
  saveArticle,
  saveChapter,
  swapChapters,
} from './articles-api'
import { ArticleStatus } from './components/article-status'
import { ArticleText } from './components/article-text'
import {
  ARTICLES_KEY,
  chapterKey,
  useArticles,
  useChapter,
} from './use-articles'

const route = getRouteApi('/_authenticated/articles/$articleId/edit')

/** Asks before leaving a form whose changes are not saved. */
function useLeaveGuard(isDirty: boolean) {
  useBlocker({
    shouldBlockFn: () =>
      isDirty && !window.confirm('ยังไม่ได้บันทึก ออกโดยทิ้งที่แก้ไว้ไหม'),
    enableBeforeUnload: isDirty,
  })
}

const saveFailed = () => toast.error('บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง')

export function EditArticlePage() {
  const { articleId } = route.useParams()
  const { chapter } = route.useSearch()
  const navigate = route.useNavigate()
  const isOwner = useSession((state) => state.isOwner)
  const articles = useArticles()
  const article = articles.data?.find(({ id }) => id === articleId)

  return (
    <>
      <PageHeader>
        <Button asChild variant='ghost' size='sm'>
          <Link
            to='/articles/$articleId'
            params={{ articleId }}
            search={{ chapter }}
          >
            <ArrowLeft /> ดูบทความ
          </Link>
        </Button>
      </PageHeader>
      <Main className='space-y-8'>
        <h1 className='text-2xl font-bold tracking-tight'>แก้บทความ</h1>
        {!isOwner && <p role='alert'>หน้านี้เปิดได้เฉพาะเจ้าของเว็บ</p>}
        {isOwner && <ArticleStatus query={articles} />}
        {isOwner && articles.data && !article && (
          <p role='alert'>ไม่พบบทความนี้</p>
        )}
        {isOwner && article && (
          <>
            <DetailsForm
              article={article}
              onDeleted={() =>
                void navigate({ to: '/articles', ignoreBlocker: true })
              }
            />
            <Chapters
              article={article}
              chapterId={chapter}
              onChapter={(id) => void navigate({ search: { chapter: id } })}
            />
          </>
        )}
      </Main>
    </>
  )
}

function DetailsForm({
  article,
  onDeleted,
}: {
  article: Article
  onDeleted: () => void
}) {
  const [draft, setDraft] = useState<ArticleDetails>({
    title: article.title,
    summary: article.summary,
    source_url: article.source_url,
    cover_card_id: article.cover_card_id,
  })
  const [deleting, setDeleting] = useState(false)
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ARTICLES_KEY })
  const save = useMutation({
    mutationFn: () => saveArticle(article.id, draft),
    onSuccess: () => {
      toast.success('บันทึกข้อมูลบทความแล้ว')
      return refresh()
    },
    onError: saveFailed,
  })
  const remove = useMutation({
    mutationFn: () => deleteArticle(article.id),
    onSuccess: () => {
      onDeleted()
      return refresh()
    },
    onError: () => toast.error('ลบบทความไม่สำเร็จ ลองใหม่อีกครั้ง'),
  })
  useLeaveGuard(
    draft.title !== article.title ||
      draft.summary !== article.summary ||
      draft.source_url !== article.source_url ||
      draft.cover_card_id !== article.cover_card_id
  )

  return (
    <form
      className='grid gap-4 rounded-lg border p-4 sm:grid-cols-2'
      onSubmit={(event: FormEvent) => {
        event.preventDefault()
        save.mutate()
      }}
    >
      <div className='space-y-2 sm:col-span-2'>
        <Label htmlFor='article-title'>ชื่อบทความ</Label>
        <Input
          id='article-title'
          required
          value={draft.title}
          onChange={({ target }) => setDraft({ ...draft, title: target.value })}
        />
      </div>
      <div className='space-y-2 sm:col-span-2'>
        <Label htmlFor='article-summary'>คำโปรย</Label>
        <Textarea
          id='article-summary'
          value={draft.summary}
          onChange={({ target }) =>
            setDraft({ ...draft, summary: target.value })
          }
        />
      </div>
      <div className='space-y-2'>
        <Label htmlFor='article-source'>ลิงก์ต้นฉบับ</Label>
        <Input
          id='article-source'
          type='url'
          pattern='https?://.*'
          placeholder='https://'
          value={draft.source_url}
          onChange={({ target }) =>
            setDraft({ ...draft, source_url: target.value })
          }
        />
      </div>
      <div className='space-y-2'>
        <Label htmlFor='article-cover'>เลขการ์ดหน้าปก</Label>
        <Input
          id='article-cover'
          placeholder='เช่น OP09-093'
          value={draft.cover_card_id ?? ''}
          onChange={({ target }) =>
            setDraft({
              ...draft,
              cover_card_id: target.value.trim().toUpperCase() || null,
            })
          }
        />
      </div>
      <div className='flex justify-between gap-3 sm:col-span-2'>
        <Button type='submit' disabled={save.isPending}>
          บันทึกข้อมูลบทความ
        </Button>
        <Button
          type='button'
          variant='outline'
          onClick={() => setDeleting(true)}
        >
          <Trash2 /> ลบบทความ
        </Button>
      </div>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title='ลบบทความนี้?'
        desc={`${article.title} จะถูกลบทุกบท และกู้คืนไม่ได้`}
        cancelBtnText='ยกเลิก'
        confirmText='ลบทั้งบทความ'
        destructive
        isLoading={remove.isPending}
        handleConfirm={() => remove.mutate()}
      />
    </form>
  )
}

function Chapters({
  article,
  chapterId,
  onChapter,
}: {
  article: Article
  chapterId: string | undefined
  onChapter: (id: string) => void
}) {
  const { chapters } = article
  const current = chapters.find(({ id }) => id === chapterId) ?? chapters.at(0)
  const chapter = useChapter(current?.id)
  const queryClient = useQueryClient()
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ARTICLES_KEY })
  const add = useMutation({
    mutationFn: () => createChapter(article, 'บทใหม่'),
    onSuccess: async (id) => {
      await refresh()
      onChapter(id)
    },
    onError: () => toast.error('เพิ่มบทไม่สำเร็จ ลองใหม่อีกครั้ง'),
  })
  const move = useMutation({
    mutationFn: ({ from, to }: { from: number; to: number }) =>
      swapChapters(chapters[from], chapters[to]),
    onError: () => toast.error('ย้ายบทไม่สำเร็จ ลองใหม่อีกครั้ง'),
    onSettled: refresh,
  })

  return (
    <section className='gap-8 max-lg:space-y-6 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]'>
      <div className='space-y-3'>
        <h2 className='text-lg font-semibold'>บทในบทความ</h2>
        <ol className='space-y-1'>
          {chapters.map(({ id, title }, i) => (
            <li key={id} className='flex items-center gap-1'>
              <Button
                variant={id === current?.id ? 'secondary' : 'ghost'}
                aria-current={id === current?.id ? 'true' : undefined}
                className='h-auto min-w-0 flex-1 justify-start text-start whitespace-normal'
                onClick={() => onChapter(id)}
              >
                {title}
              </Button>
              <Button
                size='icon'
                variant='ghost'
                className='size-8'
                aria-label={`ย้าย ${title} ขึ้น`}
                disabled={i === 0 || move.isPending}
                onClick={() => move.mutate({ from: i, to: i - 1 })}
              >
                <ArrowUp />
              </Button>
              <Button
                size='icon'
                variant='ghost'
                className='size-8'
                aria-label={`ย้าย ${title} ลง`}
                disabled={i === chapters.length - 1 || move.isPending}
                onClick={() => move.mutate({ from: i, to: i + 1 })}
              >
                <ArrowDown />
              </Button>
            </li>
          ))}
        </ol>
        <Button
          variant='outline'
          disabled={add.isPending}
          onClick={() => add.mutate()}
        >
          <Plus /> เพิ่มบท
        </Button>
      </div>
      <div>
        <ArticleStatus query={chapter} />
        {chapter.data && (
          <ChapterForm key={chapter.data.id} chapter={chapter.data} />
        )}
      </div>
    </section>
  )
}

export function ChapterForm({ chapter }: { chapter: Chapter }) {
  // The text as it is on the server, to tell whether the draft is saved.
  const [saved, setSaved] = useState(chapter)
  const [draft, setDraft] = useState(chapter)
  const [deleting, setDeleting] = useState(false)
  const { byId } = useCards()
  const queryClient = useQueryClient()
  const isDirty = draft.title !== saved.title || draft.body !== saved.body
  const save = useMutation({
    mutationFn: saveChapter,
    onSuccess: (_, sent) => {
      setSaved(sent)
      queryClient.setQueryData(chapterKey(sent.id), sent)
      toast.success('บันทึกบทนี้แล้ว')
      return queryClient.invalidateQueries({ queryKey: ARTICLES_KEY })
    },
    onError: saveFailed,
  })
  const remove = useMutation({
    mutationFn: () => deleteChapter(chapter.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ARTICLES_KEY }),
    onError: () => toast.error('ลบบทไม่สำเร็จ ลองใหม่อีกครั้ง'),
    onSettled: () => setDeleting(false),
  })
  useLeaveGuard(isDirty)

  return (
    <form
      className='space-y-4'
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate(draft)
      }}
    >
      <div className='space-y-2'>
        <Label htmlFor='chapter-title'>ชื่อบท</Label>
        <Input
          id='chapter-title'
          required
          value={draft.title}
          onChange={({ target }) => setDraft({ ...draft, title: target.value })}
        />
      </div>
      <Tabs defaultValue='write'>
        <TabsList>
          <TabsTrigger value='write'>เขียน</TabsTrigger>
          <TabsTrigger value='preview'>ดูตัวอย่าง</TabsTrigger>
        </TabsList>
        <TabsContent value='write' className='space-y-2'>
          <Textarea
            aria-label='เนื้อหา'
            aria-describedby='chapter-help'
            className='h-[60svh] resize-y leading-7'
            value={draft.body}
            onChange={({ target }) =>
              setDraft({ ...draft, body: target.value })
            }
          />
          <p id='chapter-help' className='text-sm text-muted-foreground'>
            ## หัวข้อ · **ตัวหนา** · - รายการ · ![](OP09-093) ใส่การ์ด ·
            ![4](OP09-093) ใส่การ์ดพร้อมจำนวน
          </p>
        </TabsContent>
        <TabsContent value='preview' className='rounded-md border p-4'>
          <ArticleText text={draft.body} byId={byId} />
        </TabsContent>
      </Tabs>
      <div className='flex items-center gap-3'>
        <Button type='submit' disabled={!isDirty || save.isPending}>
          {save.isPending ? 'กำลังบันทึก' : 'บันทึกบทนี้'}
        </Button>
        {isDirty && (
          <span className='text-sm text-muted-foreground'>ยังไม่ได้บันทึก</span>
        )}
        <Button
          type='button'
          variant='outline'
          className='ms-auto'
          onClick={() => setDeleting(true)}
        >
          <Trash2 /> ลบบท
        </Button>
      </div>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title='ลบบทนี้?'
        desc={`${saved.title} จะถูกลบ และกู้คืนไม่ได้`}
        cancelBtnText='ยกเลิก'
        confirmText='ลบบทนี้'
        destructive
        isLoading={remove.isPending}
        handleConfirm={() => remove.mutate()}
      />
    </form>
  )
}
