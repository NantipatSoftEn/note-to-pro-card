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
import {
  addSharedDeck,
  DeckChangedError,
  deleteSharedDeck,
  fetchSharedDeck,
  fetchSharedDecks,
  saveSharedDeck,
  type SharedDeck,
} from './shared-decks-api'

vi.mock('@/features/account/member-gate', () => ({
  MemberGate: ({ children }: { children: React.ReactNode }) => children,
}))
vi.mock(import('@/features/cards/data/card-api'), async (original) => ({
  ...(await original()),
  fetchCatalog: vi.fn(),
}))
vi.mock(import('./shared-decks-api'), async (original) => ({
  ...(await original()),
  fetchSharedDecks: vi.fn(),
  fetchSharedDeck: vi.fn(),
  addSharedDeck: vi.fn(),
  saveSharedDeck: vi.fn(),
  deleteSharedDeck: vi.fn(),
}))

const deck = (part: Partial<SharedDeck>): SharedDeck => ({
  id: 's1',
  name: 'Navy',
  leaderId: null,
  cards: {},
  note: 'จากเพื่อน',
  combos: [],
  matchups: [],
  updatedAt: 1,
  createdAt: 1,
  createdBy: 'other',
  createdByName: 'Friend',
  version: 1,
  ...part,
})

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
  return { queryClient, router }
}
const button = (name: string) => page.getByRole('button', { name, exact: true })
const note = page.getByLabelText('โน้ตเด็ค')

beforeEach(async () => {
  vi.clearAllMocks()
  await page.viewport(1400, 900)
  useSession.setState({ status: 'member', userId: 'me', isOwner: false })
  useCollection.setState({ decks: [] })
  vi.mocked(fetchCatalog).mockResolvedValue([])
  vi.mocked(fetchSharedDecks).mockResolvedValue([deck({})])
  vi.mocked(fetchSharedDeck).mockResolvedValue(deck({}))
})

it('lists shared decks with who added them, apart from private ones', async () => {
  useCollection.getState().createDeck({ name: 'Secret' })
  await open('/decks')
  await expect.element(page.getByText('เพิ่มโดย Friend')).toBeVisible()
  await expect.element(page.getByText('Secret')).not.toBeInTheDocument()
  await userEvent.click(page.getByRole('tab', { name: 'เด็คส่วนตัว' }))
  await expect.element(page.getByText('Secret')).toBeVisible()
  await expect
    .element(page.getByText('เพิ่มโดย Friend'))
    .not.toBeInTheDocument()
})

it('moves a private deck to everyone after asking', async () => {
  const id = useCollection.getState().createDeck({ name: 'Secret' })
  const { router } = await open('/decks?tab=private')
  await userEvent.click(button('ย้าย Secret ไปเด็คทุกคน'))
  expect(addSharedDeck).not.toHaveBeenCalled()
  await userEvent.click(button('ย้ายไปเด็คทุกคน'))
  await expect
    .poll(() => router.state.location.pathname)
    .toBe(`/decks/everyone/${id}`)
  expect(addSharedDeck).toHaveBeenCalledWith(
    id,
    expect.objectContaining({ name: 'Secret' })
  )
  expect(useCollection.getState().decks).toEqual([])
})

it("saves another member's deck but does not offer to delete it", async () => {
  vi.mocked(saveSharedDeck).mockResolvedValue(
    deck({ note: 'ใหม่', version: 2 })
  )
  await open('/decks/everyone/s1')
  await userEvent.fill(note, 'ใหม่')
  await expect.element(button('ลบ')).not.toBeInTheDocument()
  await userEvent.click(button('อัปเดตเด็ค'))
  expect(saveSharedDeck).toHaveBeenCalledWith(
    expect.objectContaining({ id: 's1', version: 1 }),
    expect.objectContaining({ note: 'ใหม่' })
  )
  await expect.element(button('อัปเดตเด็ค')).toBeDisabled()
  await expect.element(note).toHaveValue('ใหม่')
})

it("never saves over another member's edit", async () => {
  const { queryClient } = await open('/decks/everyone/s1')
  await expect.element(note).toHaveValue('จากเพื่อน')

  // Without changes of my own, the new version shows at once.
  const second = deck({ note: 'ฉบับสอง', version: 2 })
  queryClient.setQueryData(['shared-deck', 's1'], second)
  await expect.element(note).toHaveValue('ฉบับสอง')

  // With changes, the save still names the version they started from.
  await userEvent.fill(note, 'ของฉัน')
  const third = deck({ note: 'ฉบับสาม', version: 3 })
  queryClient.setQueryData(['shared-deck', 's1'], third)
  vi.mocked(fetchSharedDeck).mockResolvedValue(third)
  vi.mocked(saveSharedDeck).mockRejectedValue(new DeckChangedError())
  await userEvent.click(button('อัปเดตเด็ค'))
  expect(vi.mocked(saveSharedDeck).mock.calls[0][0].version).toBe(2)
  await userEvent.click(button('กลับไปที่ของฉัน'))
  await expect.element(note).toHaveValue('ของฉัน')

  await userEvent.click(button('อัปเดตเด็ค'))
  await userEvent.click(button('โหลดฉบับล่าสุด'))
  await expect.element(note).toHaveValue('ฉบับสาม')
  await expect.element(button('อัปเดตเด็ค')).toBeDisabled()
})

it('lets the member who added a deck delete it', async () => {
  vi.mocked(fetchSharedDeck).mockResolvedValue(deck({ createdBy: 'me' }))
  const { router } = await open('/decks/everyone/s1')
  await userEvent.click(button('ลบ'))
  await userEvent.click(button('ลบเด็ค'))
  await expect.poll(() => router.state.location.pathname).toBe('/decks')
  expect(deleteSharedDeck).toHaveBeenCalledWith('s1')
})

it('opens the shared deck from the old address of a moved deck', async () => {
  const { router } = await open('/decks/s1')
  await expect
    .poll(() => router.state.location.pathname)
    .toBe('/decks/everyone/s1')
})
