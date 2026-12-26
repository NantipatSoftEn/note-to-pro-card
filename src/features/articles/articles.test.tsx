import { type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import '@/styles/index.css'
import { beforeEach, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { useSession } from '@/features/account/session'
import { type CatalogRow } from '@/features/cards/data/card'
import { fetchCatalog, fetchEffects } from '@/features/cards/data/card-api'
import { Articles } from '.'
import {
  type Article,
  fetchArticles,
  fetchChapter,
  fetchShare,
  fetchSharedArticle,
  fetchSharedChapter,
  importArticle,
  saveChapter,
  startShare,
  stopShare,
} from './articles-api'
import { ChapterForm } from './edit-article'
import { ReadArticle } from './read-article'
import { SharedArticle } from './shared-article'

vi.mock('@/components/layout/header', () => ({
  Header: ({ children }: { children: ReactNode }) => children,
}))
vi.mock(import('@/features/cards/data/card-api'), async (original) => ({
  ...(await original()),
  fetchCatalog: vi.fn(),
  fetchEffects: vi.fn(),
}))
vi.mock(import('./articles-api'), async (original) => ({
  ...(await original()),
  fetchArticles: vi.fn(),
  fetchChapter: vi.fn(),
  importArticle: vi.fn(),
  saveChapter: vi.fn(),
  fetchShare: vi.fn(),
  startShare: vi.fn(),
  stopShare: vi.fn(),
  fetchSharedArticle: vi.fn(),
  fetchSharedChapter: vi.fn(),
}))
vi.mock('@/components/theme-switch', () => ({ ThemeSwitch: () => null }))

const article: Article = {
  id: 'a1',
  title: 'ไกด์ทดสอบ',
  summary: 'คำโปรย',
  source_url: 'https://example.com/guide',
  cover_card_id: null,
  updated_at: '2026-12-26',
  chapters: [
    { id: 'c1', title: 'บทแรก', position: 1 },
    { id: 'c2', title: 'บทสอง', position: 2 },
  ],
}
const zoro: CatalogRow = {
  id: 'XX01-002',
  name: 'Zoro',
  type: 'Character',
  colors: ['Red'],
  cost: 3,
  power: 5000,
  counter: 1000,
  life: null,
  attribute: '',
  traits: '',
  rarity: 'C',
  set_id: 'XX01',
  set_name: '',
  image_url: null,
  image_full_url: null,
  release_date: null,
}
const bodies: Record<string, string> = {
  c1: '## หัวข้อ\n\nเนื้อหา **ตัวหนา**\n\n![4](XX01-002)\n\n![](XX01-999)',
  c2: 'เนื้อหาบทสอง',
}

const show = (element: ReactNode) => {
  const root = createRootRoute()
  const routes = ['/', '/articles', '/articles/$articleId'].map((path) =>
    createRoute({
      getParentRoute: () => root,
      path,
      component: () => element,
    })
  )
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider
        router={createRouter({
          routeTree: root.addChildren(routes),
          history: createMemoryHistory({ initialEntries: ['/'] }),
        })}
      />
    </QueryClientProvider>
  )
}

beforeEach(async () => {
  vi.clearAllMocks()
  await page.viewport(1400, 1000)
  useSession.setState({ isOwner: false })
  vi.mocked(fetchArticles).mockResolvedValue([article])
  vi.mocked(fetchChapter).mockImplementation(async (id) => ({
    id,
    title: article.chapters.find((chapter) => chapter.id === id)?.title ?? '',
    body: bodies[id],
  }))
  vi.mocked(fetchEffects).mockResolvedValue({})
  vi.mocked(fetchCatalog).mockResolvedValue([zoro])
})

it('offers writing to the owner only', async () => {
  const { getByRole } = await show(<Articles />)
  await expect
    .element(getByRole('link', { name: 'ไกด์ทดสอบ' }))
    .toBeInTheDocument()
  expect(getByRole('button', { name: 'เขียนบทความ' }).elements()).toEqual([])
  useSession.setState({ isOwner: true })
  await expect
    .element(getByRole('button', { name: 'เขียนบทความ' }))
    .toBeInTheDocument()
})

it('imports a file with one chapter for each heading', async () => {
  useSession.setState({ isOwner: true })
  vi.mocked(importArticle).mockResolvedValue('a1')
  const { getByLabelText } = await show(<Articles />)
  const text =
    '---\r\ntitle: ไกด์: ใหม่\r\nsource: https://example.com/a\r\ncover: XX01-002\r\n---\r\n' +
    '# บทแรก\r\n## หัวข้อย่อย\r\nเนื้อหา\r\n\r\n# บทสอง\r\nจบ\r\n'
  await userEvent.upload(
    getByLabelText('ไฟล์บทความ'),
    new File([text], 'guide.md', { type: 'text/markdown' })
  )
  await vi.waitFor(() => expect(importArticle).toHaveBeenCalled())
  expect(vi.mocked(importArticle).mock.calls[0][0]).toEqual({
    title: 'ไกด์: ใหม่',
    summary: '',
    source_url: 'https://example.com/a',
    cover_card_id: 'XX01-002',
    chapters: [
      { title: 'บทแรก', body: '## หัวข้อย่อย\nเนื้อหา' },
      { title: 'บทสอง', body: 'จบ' },
    ],
  })
})

it('shows the first chapter with its cards and opens the next one', async () => {
  const onChapter = vi.fn()
  const { getByRole, getByText } = await show(
    <ReadArticle articleId='a1' chapterId='gone' onChapter={onChapter} />
  )
  await expect
    .element(getByRole('heading', { name: 'หัวข้อ' }))
    .toBeInTheDocument()
  await expect.element(getByText('Zoro', { exact: true })).toBeInTheDocument()
  await expect.element(getByText('×4')).toBeInTheDocument()
  // A card that the catalog lacks shows its number.
  await expect.element(getByText('XX01-999')).toBeInTheDocument()
  await userEvent.click(getByRole('button', { name: 'บทสอง' }).last())
  expect(onChapter).toHaveBeenCalledWith('c2')
})

it('saves a chapter and shows a preview of it', async () => {
  const { getByRole, getByText } = await show(
    <ChapterForm chapter={{ id: 'c2', title: 'บทสอง', body: bodies.c2 }} />
  )
  const save = getByRole('button', { name: 'บันทึกบทนี้' })
  await expect.element(save).toBeDisabled()
  await userEvent.fill(getByRole('textbox', { name: 'เนื้อหา' }), '## ใหม่')
  await userEvent.click(getByRole('tab', { name: 'ดูตัวอย่าง' }))
  await expect.element(getByRole('heading', { name: 'ใหม่' })).toBeVisible()
  await userEvent.click(save)
  await expect.element(save).toBeDisabled()
  expect(vi.mocked(saveChapter).mock.calls[0][0]).toEqual({
    id: 'c2',
    title: 'บทสอง',
    body: '## ใหม่',
  })
  expect(getByText('ยังไม่ได้บันทึก').elements()).toEqual([])
})

it('lets the owner make a link, choose what it opens and stop it', async () => {
  useSession.setState({ isOwner: true })
  vi.mocked(fetchShare).mockResolvedValue(null)
  const { getByRole } = await show(
    <ReadArticle articleId='a1' chapterId='c1' onChapter={vi.fn()} />
  )
  await userEvent.click(getByRole('button', { name: 'แชร์' }))
  // The safe choice comes first.
  await expect.element(getByRole('radio', { name: 'แค่บทแรก' })).toBeChecked()
  await userEvent.click(getByRole('radio', { name: 'ทั้งเรื่อง' }))
  vi.mocked(fetchShare).mockResolvedValue({ token: 'abc', whole: true })
  await userEvent.click(getByRole('button', { name: 'สร้างลิงก์' }))
  await expect
    .element(getByRole('textbox', { name: 'ลิงก์บทความ' }))
    .toHaveValue(`${window.location.origin}/share/abc`)
  expect(startShare).toHaveBeenCalledWith('a1', true)
  vi.mocked(fetchShare).mockResolvedValue(null)
  await userEvent.click(getByRole('button', { name: 'หยุดแชร์' }))
  await expect
    .element(getByRole('button', { name: 'สร้างลิงก์' }))
    .toBeInTheDocument()
  expect(stopShare).toHaveBeenCalledWith('a1')
})

it('has no share button for other members', async () => {
  const { getByRole } = await show(
    <ReadArticle articleId='a1' chapterId='c1' onChapter={vi.fn()} />
  )
  await expect
    .element(getByRole('heading', { name: 'หัวข้อ' }))
    .toBeInTheDocument()
  expect(getByRole('button', { name: 'แชร์' }).elements()).toEqual([])
})

const shared = {
  ...article,
  chapters: article.chapters.map((chapter, i) => ({
    ...chapter,
    open: i === 0,
  })),
}

it('shows a shared chapter with its cards and without the catalog', async () => {
  vi.mocked(fetchSharedArticle).mockResolvedValue(shared)
  vi.mocked(fetchSharedChapter).mockResolvedValue({
    id: 'c1',
    title: 'บทแรก',
    body: bodies.c1,
    cards: [zoro],
  })
  const { getByText } = await show(
    <SharedArticle token='abc' chapterId={undefined} onChapter={vi.fn()} />
  )
  await expect.element(getByText('Zoro', { exact: true })).toBeInTheDocument()
  expect(fetchSharedChapter).toHaveBeenCalledWith('abc', 'c1')
  expect(fetchCatalog).not.toHaveBeenCalled()
})

it('asks to sign in for a chapter that is not shared', async () => {
  vi.mocked(fetchSharedArticle).mockResolvedValue(shared)
  const { getByRole } = await show(
    <SharedArticle token='abc' chapterId='c2' onChapter={vi.fn()} />
  )
  await expect
    .element(getByRole('link', { name: 'เข้าสู่ระบบเพื่ออ่านต่อ' }))
    .toHaveAttribute('href', '/articles/a1?chapter=c2')
  expect(fetchSharedChapter).not.toHaveBeenCalled()
})

it('tells when a link no longer works', async () => {
  vi.mocked(fetchSharedArticle).mockResolvedValue(null)
  const { getByRole } = await show(
    <SharedArticle token='gone' chapterId={undefined} onChapter={vi.fn()} />
  )
  await expect
    .element(getByRole('alert'))
    .toHaveTextContent('ลิงก์นี้ใช้ไม่ได้')
})
