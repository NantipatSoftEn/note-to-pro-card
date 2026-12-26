import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import '@/styles/index.css'
import { toast } from 'sonner'
import { beforeEach, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { type Deck, useCollection } from '@/stores/collection-store'
import { type CatalogRow } from '@/features/cards/data/card'
import { fetchCatalog } from '@/features/cards/data/card-api'
import { newCombo } from './data/combos'
import { newMatchup } from './data/matchups'
import { DeckEditor } from './deck-builder'

vi.mock('@/components/layout/header', () => ({
  Header: ({ children }: { children: React.ReactNode }) => children,
}))
vi.mock(import('@/features/cards/data/card-api'), async (original) => ({
  ...(await original()),
  fetchCatalog: vi.fn(),
}))

const row = (id: string, part: Partial<CatalogRow>): CatalogRow => ({
  id,
  name: id,
  type: 'Character',
  colors: ['Blue'],
  cost: 1,
  power: 2000,
  counter: 1000,
  life: null,
  attribute: 'Slash',
  traits: 'Navy',
  rarity: 'C',
  set_id: 'XX01',
  set_name: '',
  image_url: null,
  image_full_url: null,
  release_date: null,
  ...part,
})

/** The editor on a route of its own, next to a page to leave to. */
async function open(deck: Partial<Deck>) {
  const id = useCollection.getState().createDeck(deck)
  function Editor() {
    const saved = useCollection((state) => state.decks.find((d) => d.id === id))
    return saved ? <DeckEditor saved={saved} /> : null
  }
  const root = createRootRoute()
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({
        getParentRoute: () => root,
        path: '/decks',
        component: () => 'deck list',
      }),
      createRoute({
        getParentRoute: () => root,
        path: '/decks/$deckId',
        component: Editor,
      }),
    ]),
    history: createMemoryHistory({ initialEntries: [`/decks/${id}`] }),
  })
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  )
  const stored = () =>
    useCollection.getState().decks.find((item) => item.id === id)
  return { stored }
}

beforeEach(async () => {
  await page.viewport(1400, 900)
  vi.mocked(fetchCatalog).mockResolvedValue([
    row('XX01-001', { type: 'Leader', cost: null, counter: null, life: 5 }),
    row('XX01-002', { name: 'Koby' }),
    row('XX01-003', { name: 'Garp', cost: 5, counter: null }),
    row('XX01-004', { name: 'Zoro', colors: ['Green'] }),
    row('XX01-005', { name: 'Kid', type: 'Leader', colors: ['Green'] }),
  ])
})

const button = (name: string | RegExp) =>
  page.getByRole('button', { name, exact: true })

it('saves changes only when asked', async () => {
  const { stored } = await open({ name: 'Navy', leaderId: 'XX01-001' })
  await expect.element(button('อัปเดตเด็ค')).toBeDisabled()
  await expect.element(button('Koby XX01-002')).toBeInTheDocument()
  // Another color than the Leader's.
  expect(button('Zoro XX01-004').elements()).toHaveLength(0)

  await userEvent.click(button('Koby XX01-002'))
  await userEvent.click(button('Koby XX01-002'))
  await expect
    .element(page.getByRole('group', { name: 'Koby ×2' }))
    .toBeInTheDocument()
  expect(stored()?.cards).toEqual({})

  await userEvent.click(button('อัปเดตเด็ค'))
  expect(stored()?.cards).toEqual({ 'XX01-002': 2 })
  await expect.element(button('อัปเดตเด็ค')).toBeDisabled()

  await userEvent.hover(page.getByRole('group', { name: 'Koby ×2' }))
  await userEvent.click(button('ลด Koby'))
  await expect
    .element(page.getByRole('group', { name: 'Koby ×1' }))
    .toBeInTheDocument()
  expect(stored()?.cards).toEqual({ 'XX01-002': 2 })
})

it('asks before leaving with unsaved changes', async () => {
  const { stored } = await open({ name: 'Navy', leaderId: 'XX01-001' })
  await userEvent.click(button('Garp XX01-003'))
  await userEvent.click(page.getByRole('link', { name: 'เด็คส่วนตัว' }))
  await userEvent.click(button('อยู่ต่อ'))
  await expect
    .element(page.getByRole('group', { name: 'Garp ×1' }))
    .toBeInTheDocument()

  await userEvent.click(page.getByRole('link', { name: 'เด็คส่วนตัว' }))
  await userEvent.click(button('ออกโดยไม่บันทึก'))
  await expect.element(page.getByText('deck list')).toBeInTheDocument()
  expect(stored()?.cards).toEqual({})
})

it('saves a copy as a new deck and leaves the old one as it was', async () => {
  const { stored } = await open({ name: 'Copied', leaderId: 'XX01-001' })
  await userEvent.click(button('Garp XX01-003'))
  await userEvent.click(button('บันทึกเป็นเด็คใหม่'))
  const copy = () =>
    useCollection
      .getState()
      .decks.find((deck) => deck.name === 'Copied (สำเนา)')
  await expect.poll(copy).toBeDefined()
  expect(copy()?.cards).toEqual({ 'XX01-003': 1 })
  expect(stored()?.cards).toEqual({})
})

it('builds a combo and saves it with the deck', async () => {
  const { stored } = await open({
    name: 'Navy',
    leaderId: 'XX01-001',
    cards: { 'XX01-002': 4, 'XX01-003': 2 },
  })
  await userEvent.click(button(/^คอมโบ/))
  await userEvent.click(button('คอมโบใหม่'))

  const board = page.getByRole('application')
  const place = (name: string) => button(`วาง ${name} บนบอร์ด`).first()
  await userEvent.dragAndDrop(place('Koby'), board, {
    targetPosition: { x: 120, y: 120 },
  })
  await expect
    .element(page.getByRole('group', { name: 'Koby การ์ดรอง' }))
    .toBeVisible()
  await userEvent.click(place('Garp'))
  await userEvent.click(button('คีย์การ์ด Garp'))
  await expect
    .element(page.getByRole('group', { name: 'Garp คีย์การ์ด' }))
    .toBeVisible()

  // An arrow drawn from one card and dropped anywhere on the other.
  await userEvent.dragAndDrop(
    page.getByLabelText('โยงเส้นจาก Koby'),
    page.getByRole('group', { name: 'Garp คีย์การ์ด' })
  )
  await userEvent.fill(page.getByLabelText('ข้อความบนเส้น'), 'จั่ว 1')
  await userEvent.click(button('แปะโน้ต'))
  await userEvent.fill(page.getByLabelText('โน้ตบนบอร์ด'), 'เล่นเทิร์น 5')
  expect(stored()?.combos).toBeUndefined()

  await userEvent.click(button('อัปเดตเด็ค'))
  const combo = stored()!.combos![0]
  const [koby, garp] = combo.cards
  expect(combo.cards.map(({ cardId, key }) => [cardId, key])).toEqual([
    ['XX01-002', false],
    ['XX01-003', true],
  ])
  expect(combo.links).toEqual([
    { id: expect.any(String), from: koby.id, to: garp.id, text: 'จั่ว 1' },
  ])
  expect(combo.notes[0].text).toBe('เล่นเทิร์น 5')
  await expect.element(button('อัปเดตเด็ค')).toBeDisabled()
})

it('shows the board on the whole screen, with the cards on demand', async () => {
  await open({
    name: 'Navy',
    leaderId: 'XX01-001',
    cards: { 'XX01-002': 4 },
  })
  await userEvent.click(button(/^คอมโบ/))
  await userEvent.click(button('คอมโบใหม่'))
  await userEvent.click(button('เต็มจอ'))
  const full = page.getByRole('dialog')
  const board = full.getByRole('application')
  await expect.element(board).toBeVisible()
  const { width, height } = board.element().getBoundingClientRect()
  expect(width).toBe(1400)
  expect(height).toBeGreaterThan(820)

  const card = full.getByRole('button', { name: 'วาง Koby บนบอร์ด' })
  expect(card.elements()).toHaveLength(0)
  await userEvent.click(full.getByRole('button', { name: 'การ์ด' }))
  await userEvent.dragAndDrop(card, board, {
    targetPosition: { x: 400, y: 300 },
  })
  await expect
    .element(full.getByRole('group', { name: 'Koby การ์ดรอง' }))
    .toBeVisible()
  await userEvent.click(button('ออกจากเต็มจอ'))
  await expect.element(full).not.toBeInTheDocument()
  await expect
    .element(page.getByRole('group', { name: 'Koby การ์ดรอง' }))
    .toBeVisible()
})

it('groups cards in a box that moves, changes colour and locks', async () => {
  const combo = {
    ...newCombo('Hit'),
    cards: [
      { id: 'a', cardId: 'XX01-002', x: 0, y: 0, key: false },
      { id: 'b', cardId: 'XX01-003', x: 500, y: 0, key: false },
    ],
    notes: [{ id: 'n', text: 'รอ', x: 520, y: 260 }],
  }
  const { stored } = await open({
    name: 'Navy',
    leaderId: 'XX01-001',
    cards: { 'XX01-002': 4, 'XX01-003': 4 },
    combos: [combo],
  })
  await userEvent.click(button(/^คอมโบ/))
  const koby = page.getByRole('group', { name: 'Koby การ์ดรอง' })
  await expect.element(koby).toBeVisible()

  await userEvent.click(button('ตีกรอบ'))
  const layer = page.getByTestId('draw-frame')
  const from = layer.element().getBoundingClientRect()
  const card = koby.element().getBoundingClientRect()
  await userEvent.dragAndDrop(layer, layer, {
    sourcePosition: {
      x: card.left - from.left - 20,
      y: card.top - from.top - 60,
    },
    targetPosition: {
      x: card.right - from.left + 20,
      y: card.bottom - from.top + 40,
    },
  })
  await expect.element(layer).not.toBeInTheDocument()
  await userEvent.fill(page.getByLabelText('ชื่อกลุ่ม'), 'ตัวเปิด')
  const frame = page.getByRole('group', { name: 'กรอบ ตัวเปิด' })
  const pickColor = async (label: string, name: string) => {
    await userEvent.click(button(label))
    // The picker that was open before may still be fading out.
    const picker = page.getByRole('dialog', { name: label })
    await userEvent.click(picker.getByRole('button', { name }))
  }
  await pickColor('เปลี่ยนสีกรอบ', 'เขียว')
  await pickColor('เปลี่ยนสีโน้ต', 'ชมพู')

  /** Pulls the box down by its empty lower part. */
  const drag = () => {
    const { width, height } = frame.element().getBoundingClientRect()
    return userEvent.dragAndDrop(frame, frame, {
      sourcePosition: { x: width / 2, y: height - 20 },
      targetPosition: { x: width / 2, y: height + 40 },
      // The first move only starts a drag.
      steps: 5,
    })
  }
  await drag()
  await userEvent.click(button('อัปเดตเด็ค'))
  const saved = stored()!.combos![0]
  expect(saved.frames).toMatchObject([
    { name: 'ตัวเปิด', color: 'green', locked: false },
  ])
  expect(saved.notes[0]).toMatchObject({ color: 'pink', x: 520, y: 260 })
  expect(saved.cards[0].y).toBeGreaterThan(20)
  expect(saved.cards[1]).toEqual(combo.cards[1])

  await userEvent.click(button('ล็อคกรอบ'))
  await expect.element(button('ลบกรอบ')).not.toBeInTheDocument()
  await expect.element(button('เอา Koby ออกจากบอร์ด')).not.toBeInTheDocument()
  await drag()
  await userEvent.click(button('อัปเดตเด็ค'))
  expect(stored()!.combos![0].cards).toEqual(saved.cards)
  expect(stored()!.combos![0].frames).toEqual([
    { ...saved.frames![0], locked: true },
  ])
})

it('gives a pile of DON!! to a card and changes its number', async () => {
  const { stored } = await open({
    name: 'Navy',
    leaderId: 'XX01-001',
    cards: { 'XX01-002': 4 },
    combos: [
      {
        ...newCombo('Hit'),
        cards: [{ id: 'a', cardId: 'XX01-002', x: 0, y: 0, key: false }],
      },
    ],
  })
  await userEvent.click(button(/^คอมโบ/))
  const koby = page.getByRole('group', { name: 'Koby การ์ดรอง' })
  await userEvent.dragAndDrop(button('วางกองด้งบนบอร์ด').first(), koby)
  const group = page.getByRole('group', { name: /^ด้ง/ })
  await expect.element(group.getByText('+1000')).toBeVisible()
  await userEvent.click(button('เพิ่มด้ง'))
  await expect.element(group.getByText('+2000')).toBeVisible()
  await userEvent.fill(page.getByLabelText('จำนวนด้ง'), '25')
  await expect.element(group.getByText('+10000')).toBeVisible()
  await expect.element(button('เพิ่มด้ง')).toBeDisabled()
  await userEvent.fill(page.getByLabelText('จำนวนด้ง'), '4')
  await userEvent.click(button('ด้งนอน'))
  const pile = page.getByRole('group', { name: 'ด้งนอน 4 ใบ' })
  await expect.element(pile).toBeVisible()
  await userEvent.click(button('อัปเดตเด็ค'))
  expect(stored()!.combos![0].dons).toMatchObject([
    { count: 4, rested: true, on: 'a' },
  ])

  // The card takes its pile along.
  const before = pile.element().getBoundingClientRect()
  await userEvent.dragAndDrop(koby, koby, {
    sourcePosition: { x: 60, y: 15 },
    targetPosition: { x: 60, y: 95 },
    steps: 5,
  })
  expect(pile.element().getBoundingClientRect().y).toBeGreaterThan(
    before.y + 40
  )
  await userEvent.click(button('เอา Koby ออกจากบอร์ด'))
  await expect.element(pile).not.toBeInTheDocument()
})

it('picks several cards and pastes them on another board', async () => {
  const combo = {
    ...newCombo('Hit'),
    cards: [
      { id: 'a', cardId: 'XX01-002', x: 0, y: 0, key: true },
      { id: 'b', cardId: 'XX01-003', x: 300, y: 0, key: false },
    ],
    links: [{ id: 'l', from: 'a', to: 'b', text: 'จั่ว 1' }],
  }
  const { stored } = await open({
    name: 'Navy',
    leaderId: 'XX01-001',
    cards: { 'XX01-002': 4, 'XX01-003': 4 },
    combos: [combo],
  })
  await userEvent.click(button(/^คอมโบ/))
  await userEvent.click(button('เลือกหลายชิ้น'))
  const koby = page.getByRole('group', { name: 'Koby คีย์การ์ด' })
  const garp = page.getByRole('group', { name: 'Garp การ์ดรอง' })
  // Below the round buttons of the cards.
  const position = { x: 40, y: 40 }
  await userEvent.click(koby, { position })
  await expect.element(button('คัดลอก 1')).toBeVisible()
  await userEvent.click(garp, { position })
  await expect.element(button('คัดลอก 2')).toBeVisible()
  // A second tap takes one out again.
  await userEvent.click(garp, { position })
  await expect.element(button('คัดลอก 1')).toBeVisible()
  await userEvent.click(garp, { position })

  await userEvent.click(button('คัดลอก 2'))
  await userEvent.click(button('คอมโบใหม่'))
  await userEvent.click(button('วาง 2'))
  await expect.element(garp).toBeVisible()
  await userEvent.click(button('อัปเดตเด็ค'))
  const [first, second] = stored()!.combos!
  expect(first).toEqual(combo)
  expect(second.cards.map(({ cardId, key }) => [cardId, key])).toEqual([
    ['XX01-002', true],
    ['XX01-003', false],
  ])
  expect(second.links).toMatchObject([
    { from: second.cards[0].id, to: second.cards[1].id, text: 'จั่ว 1' },
  ])

  // The same with the keyboard. What was pasted is still selected.
  await userEvent.keyboard('{Control>}cv{/Control}')
  await expect.poll(() => garp.elements().length).toBe(2)

  // A drag over an empty part marks what lies in the area.
  await userEvent.click(button(/^Hit$/))
  await userEvent.click(button('เลือกหลายชิ้น'))
  const board = page.getByRole('application')
  const { width, height } = board.element().getBoundingClientRect()
  await userEvent.dragAndDrop(board, board, {
    sourcePosition: { x: 5, y: 5 },
    targetPosition: { x: width - 5, y: height - 150 },
    steps: 5,
  })
  await expect.element(button('คัดลอก 2')).toBeVisible()
  await userEvent.click(garp, { position })
  await expect.element(button('คัดลอก 1')).toBeVisible()
})

it('keeps a plan and boards against decks of my own', async () => {
  const { createDeck, updateDeck, deleteDeck } = useCollection.getState()
  const kidId = createDeck({
    name: 'Kid rush',
    leaderId: 'XX01-005',
    cards: { 'XX01-004': 3 },
  })
  createDeck({ name: 'Empty' })
  const { stored } = await open({
    name: 'Navy',
    leaderId: 'XX01-001',
    cards: { 'XX01-002': 4 },
  })
  await userEvent.click(button(/^เจอเด็คอื่น/))
  await userEvent.click(button('เพิ่มเด็คคู่แข่ง'))
  // The open deck is not an opponent of itself.
  expect(button(/^Navy/).elements()).toHaveLength(0)
  await userEvent.click(button(/Kid rush 3\/50 ใบ$/))
  await userEvent.click(button('เล่นหลัง'))
  await userEvent.fill(page.getByLabelText('แผนการเล่น'), 'กดดันเร็ว')

  await userEvent.click(button('คอมโบใหม่'))
  await userEvent.click(button('วาง Koby บนบอร์ด').first())
  await userEvent.click(button('คู่แข่ง').first())
  // Only the cards of that deck.
  await expect.element(button('วาง Zoro บนบอร์ด').first()).toBeVisible()
  await expect.element(button('วาง Kid บนบอร์ด').first()).toBeVisible()
  expect(button('วาง Garp บนบอร์ด').elements()).toHaveLength(0)
  expect(page.getByLabelText('ค้นหาการ์ดคู่แข่ง').elements()).toHaveLength(0)
  await userEvent.dragAndDrop(
    button('วาง Zoro บนบอร์ด').first(),
    page.getByRole('application'),
    { targetPosition: { x: 500, y: 300 } }
  )
  await expect
    .element(page.getByRole('group', { name: 'Zoro คู่แข่ง' }))
    .toBeVisible()

  // A second one starts empty and leaves the first as it is.
  await userEvent.click(button('เพิ่มเด็คคู่แข่ง'))
  await userEvent.click(button(/Empty 0\/50 ใบ$/))
  await expect.element(page.getByLabelText('แผนการเล่น')).toHaveValue('')

  await userEvent.click(button('อัปเดตเด็ค'))
  const [kid, second] = stored()!.matchups!
  expect(kid).toMatchObject({
    name: 'Kid rush',
    deckId: kidId,
    leaderId: 'XX01-005',
    turn: 'second',
    plan: 'กดดันเร็ว',
  })
  expect(kid.combos[0].cards.map(({ cardId, foe }) => [cardId, foe])).toEqual([
    ['XX01-002', undefined],
    ['XX01-004', true],
  ])
  expect(second.combos).toEqual([])
  expect(stored()?.combos).toBeUndefined()

  // A change to the opposing deck shows up here, and marks what left it.
  await userEvent.click(button(/Kid rush$/))
  updateDeck(kidId, { leaderId: 'XX01-001', cards: { 'XX01-003': 4 } })
  await expect.element(button('วาง Garp บนบอร์ด').first()).toBeVisible()
  await expect.element(page.getByText('ไม่อยู่ในเด็คแล้ว')).toBeVisible()

  // Without the deck its last Leader stays, and all cards can be searched.
  deleteDeck(kidId)
  await expect.element(button('ผูกเด็ค')).toBeVisible()
  await expect
    .element(page.getByLabelText('ค้นหาการ์ดคู่แข่ง').first())
    .toBeVisible()
  await expect
    .element(page.getByLabelText('แผนการเล่น'))
    .toHaveValue('กดดันเร็ว')
  expect(stored()!.matchups![0].leaderId).toBe('XX01-001')
})

it('links a deck to an opponent that was added from a Leader', async () => {
  const deckId = useCollection
    .getState()
    .createDeck({ name: 'Kid rush', leaderId: 'XX01-005' })
  const old = { ...newMatchup('Kid', 'XX01-005'), plan: 'กดดันเร็ว' }
  const { stored } = await open({
    name: 'Navy',
    leaderId: 'XX01-001',
    matchups: [old],
  })
  await userEvent.click(button(/^เจอเด็คอื่น/))
  await userEvent.click(button('ผูกเด็ค'))
  await userEvent.click(button(/Kid rush 0\/50 ใบ$/))
  await expect.element(button('ผูกกับ Kid rush')).toBeVisible()
  await userEvent.click(button('อัปเดตเด็ค'))
  expect(stored()?.matchups).toEqual([{ ...old, deckId }])
})

it('copies both decks and the plan as a prompt for an AI', async () => {
  // Real numbers, because the effect texts that ship with the site are used.
  vi.mocked(fetchCatalog).mockResolvedValue([
    row('XX01-001', { type: 'Leader', cost: null, counter: null, life: 5 }),
    row('XX01-002', { name: 'Koby' }),
    row('OP05-051', { name: 'Borsalino' }),
  ])
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  const info = vi.spyOn(toast, 'info')
  const deckId = useCollection.getState().createDeck({
    name: 'Blue foe',
    leaderId: 'XX01-001',
    cards: { 'OP05-051': 3 },
  })
  await open({
    name: 'Navy',
    leaderId: 'XX01-001',
    cards: { 'XX01-002': 4 },
    matchups: [
      { ...newMatchup('Foe', '', deckId), turn: 'second', plan: 'กดดันเร็ว' },
      newMatchup('Unlinked', 'XX01-001'),
    ],
  })
  await userEvent.click(button(/^เจอเด็คอื่น/))
  // Changes that are not saved yet count too.
  await userEvent.fill(page.getByLabelText('สิ่งที่ต้องระวัง'), 'บล็อกเกอร์')
  await userEvent.click(button('คัดลอก prompt ให้ AI'))
  expect(copy).toHaveBeenCalledTimes(1)
  const prompt = copy.mock.calls[0][0]
  const [, mine, foe, notes, answer] = prompt.split('\n\n')
  expect(mine).toContain('## เด็คของฉัน: Navy (4 ใบ)')
  expect(mine).toContain('ลีดเดอร์: XX01-001')
  expect(mine).toContain('4x XX01-002 Koby | Character | Blue | Cost 1')
  expect(foe).toContain('## เด็คของคู่แข่ง: Blue foe (3 ใบ)')
  expect(foe).toMatch(/3x OP05-051 Borsalino .*\n {2}\[On Play\]/)
  expect(notes).toContain('- ลำดับการเล่น: เล่นหลัง')
  expect(notes).toContain('- สิ่งที่ต้องระวัง: บล็อกเกอร์')
  expect(notes).toContain('- แผนการเล่น: กดดันเร็ว')
  expect(notes).not.toContain('การ์ดที่ควรเก็บ')
  expect(answer).toContain('2. การ์ดที่ควรเก็บ')

  await userEvent.click(button(/Unlinked$/))
  await userEvent.click(button('คัดลอก prompt ให้ AI'))
  expect(info).toHaveBeenCalledWith(expect.stringContaining('ผูกเด็ค'))
  expect(copy).toHaveBeenCalledTimes(1)
  copy.mockRestore()
  info.mockRestore()
})

it('shows what the effects in the deck do and marks their cards', async () => {
  // Real numbers, because the effect texts that ship with the site are used.
  vi.mocked(fetchCatalog).mockResolvedValue([
    row('OP05-051', { name: 'Borsalino' }),
    row('OP02-059', { name: 'Hancock', type: 'Event' }),
  ])
  await open({ name: 'Blue', cards: { 'OP05-051': 4, 'OP02-059': 3 } })
  const bottom = page.getByRole('button', {
    name: 'ส่งตัวละครลงใต้กองเด็ค 4 ใบ',
  })
  await expect
    .element(page.getByRole('button', { name: 'จั่วการ์ด 3 ใบ' }))
    .toBeVisible()
  await userEvent.click(bottom)
  await expect
    .element(page.getByRole('group', { name: 'Hancock ×3' }))
    .toHaveClass('opacity-25')
  await expect
    .element(page.getByRole('group', { name: 'Borsalino ×4' }))
    .not.toHaveClass('opacity-25')
})
