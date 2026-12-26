import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { routeTree } from '@/routeTree.gen'
import '@/styles/index.css'
import { beforeEach, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { useCollection } from '@/stores/collection-store'
import { useSession } from '@/features/account/session'
import { fetchCatalog } from '@/features/cards/data/card-api'
import { type Combo, newCombo } from '@/features/decks/data/combos'
import { newMatchup } from '@/features/decks/data/matchups'
import {
  fetchSharedBoards,
  fetchSharedDeck,
  fetchSharedDecks,
  type SharedDeck,
} from '@/features/decks/shared-decks-api'

vi.mock('@/features/account/member-gate', () => ({
  MemberGate: ({ children }: { children: React.ReactNode }) => children,
}))
vi.mock(import('@/features/cards/data/card-api'), async (original) => ({
  ...(await original()),
  fetchCatalog: vi.fn(),
}))
vi.mock(import('@/features/decks/shared-decks-api'), async (original) => ({
  ...(await original()),
  fetchSharedDecks: vi.fn(),
  fetchSharedBoards: vi.fn(),
  fetchSharedDeck: vi.fn(),
}))

const combo = (name: string): Combo => ({
  ...newCombo(name),
  cards: [{ id: 'c', cardId: 'XX01-002', x: 0, y: 0, key: true }],
  notes: [{ id: 'n', text: 'เทิร์น 5', x: 300, y: 0 }],
})
const against = combo('Counter Kid')
const navy: SharedDeck = {
  id: 's1',
  name: 'Navy',
  leaderId: null,
  cards: {},
  note: '',
  combos: [combo('Opening')],
  matchups: [{ ...newMatchup('Kid', '', 's2'), combos: [against] }],
  updatedAt: 2,
  createdAt: 1,
  createdBy: 'other',
  createdByName: 'Friend',
  version: 1,
}
const kid: SharedDeck = {
  ...navy,
  id: 's2',
  name: 'Kid rush',
  combos: [],
  matchups: [],
}

async function open(path: string) {
  const queryClient = new QueryClient()
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  await render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
  return { router }
}
const items = page.getByRole('main').getByRole('listitem')

beforeEach(async () => {
  await page.viewport(1400, 900)
  useSession.setState({ status: 'member', userId: 'me', isOwner: false })
  useCollection.setState({ decks: [] })
  vi.mocked(fetchCatalog).mockResolvedValue([])
  vi.mocked(fetchSharedDecks).mockResolvedValue([navy, kid])
  vi.mocked(fetchSharedBoards).mockResolvedValue([navy, kid])
  vi.mocked(fetchSharedDeck).mockResolvedValue(navy)
})

it('lists combos with one deck, or both for an opponent', async () => {
  useCollection
    .getState()
    .createDeck({ name: 'Secret', combos: [combo('Mine')] })
  await open('/combos')
  await expect.poll(() => items.elements().length).toBe(3)
  await expect.element(items.nth(0)).toHaveTextContent(/Mine.*ส่วนตัว.*Secret/)
  await expect.element(items.nth(1)).toHaveTextContent(/Opening.*Navy/)
  await expect.element(items.nth(1)).not.toHaveTextContent('เจอ')
  await expect
    .element(items.nth(2))
    .toHaveTextContent(/Counter Kid.*Navy.*เจอ.*Kid rush/)

  await userEvent.fill(page.getByLabelText('ค้นหาคอมโบ'), 'kid rush')
  await expect.poll(() => items.elements().length).toBe(1)
})

it('shows a board without changing it, then opens it for editing', async () => {
  const { router } = await open('/combos')
  await userEvent.click(page.getByRole('link', { name: 'Counter Kid' }))
  await expect
    .element(page.getByRole('application', { name: 'บอร์ด Counter Kid' }))
    .toBeVisible()
  await expect
    .element(page.getByLabelText('โน้ตบนบอร์ด'))
    .toHaveAttribute('readonly')
  for (const name of ['ลบโน้ต', 'เปลี่ยนสีโน้ต', /ออกจากบอร์ด$/])
    expect(page.getByRole('button', { name }).elements()).toHaveLength(0)

  await userEvent.click(page.getByRole('link', { name: 'แก้คอมโบ' }))
  await expect
    .poll(() => router.state.location.pathname)
    .toBe('/decks/everyone/s1')
  await expect
    .element(page.getByLabelText('ชื่อคอมโบ'))
    .toHaveValue('Counter Kid')
  await expect
    .element(page.getByLabelText('ชื่อเด็คคู่แข่ง'))
    .toHaveValue('Kid')
})

it('says so when the combo is gone', async () => {
  await open('/combos/s1/nothing')
  await expect.element(page.getByText(/ไม่พบคอมโบนี้/)).toBeVisible()
})
