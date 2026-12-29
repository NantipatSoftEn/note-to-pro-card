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
import { type CatalogRow } from '@/features/cards/data/card'
import { fetchCatalog, fetchEffects } from '@/features/cards/data/card-api'
import { Replays } from '.'
import { readHar } from './data/read-har'
import { sampleHar } from './data/sample'
import {
  fetchReplay,
  fetchReplays,
  saveNames,
  saveNotes,
  saveReplay,
  setShared,
} from './replays-api'
import { OwnReplay } from './view-replay'

vi.mock('@/features/cards/components/page-header', async (original) => ({
  ...(await original<object>()),
  PageHeader: () => null,
}))
vi.mock(import('@/features/cards/data/card-api'), async (original) => ({
  ...(await original()),
  fetchCatalog: vi.fn(),
  fetchEffects: vi.fn(),
}))
vi.mock(import('./replays-api'), async (original) => ({
  ...(await original()),
  fetchReplays: vi.fn(),
  fetchReplay: vi.fn(),
  saveReplay: vi.fn(),
  saveNames: vi.fn(),
  saveNotes: vi.fn(),
  setShared: vi.fn(),
}))

const row = (id: string, part: Partial<CatalogRow>): CatalogRow => ({
  id,
  name: id,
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
  ...part,
})
const summary = {
  id: 'r1',
  match_id: 'a690ddee-16bb-4c39-bce1-6f66fb4d7b0f',
  my_leader: 'XX01-001',
  foe_leader: 'XX01-004',
  my_name: 'Army',
  foe_name: 'Rival',
  won: false,
  turns: 2,
  created_at: '2026-12-28T00:00:00Z',
}

beforeEach(async () => {
  vi.clearAllMocks()
  await page.viewport(1400, 1000)
  vi.mocked(fetchCatalog).mockResolvedValue([
    row('XX01-001', { name: 'Luffy', type: 'Leader', counter: null }),
    row('XX01-002', { name: 'Zoro' }),
    row('XX01-003', { name: 'Usopp', counter: 2000 }),
    row('XX01-004', { name: 'Kaido', type: 'Leader', counter: null }),
  ])
  vi.mocked(fetchEffects).mockResolvedValue({})
  vi.mocked(fetchReplays).mockResolvedValue([summary])
  vi.mocked(fetchReplay).mockResolvedValue({
    ...summary,
    data: readHar(sampleHar()).replay,
    notes: {},
    share_token: null,
  })
  vi.mocked(saveNotes).mockResolvedValue()
})

function show(element: ReactNode) {
  const root = createRootRoute()
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({
        getParentRoute: () => root,
        path: '/',
        component: () => element,
      }),
      createRoute({
        getParentRoute: () => root,
        path: '/replays',
        component: () => <p>all replays</p>,
      }),
      createRoute({
        getParentRoute: () => root,
        path: '/replays/$replayId',
        component: () => <p>opened</p>,
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  return render(
    <QueryClientProvider client={new QueryClient()}>
      {/* The site's own routes are registered, not these. */}
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  )
}
const button = (name: string | RegExp) =>
  page.getByRole('button', { name, exact: true })

it('imports a file for the chosen side and opens it', async () => {
  vi.mocked(saveReplay).mockResolvedValue('new')
  await show(<Replays />)
  await expect.element(page.getByText('Army เจอ Rival')).toBeInTheDocument()
  await expect.element(button('#a690ddee')).toBeInTheDocument()
  await button('นำเข้ารีเพลย์').click()
  await page
    .getByLabelText('ไฟล์ HAR')
    .upload(new File(['no'], 'a.har', { type: 'application/json' }))
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent('ไม่ใช่ไฟล์ HAR')
  await page
    .getByLabelText('ไฟล์ HAR')
    .upload(new File([sampleHar()], 'b.har', { type: 'application/json' }))
  await expect
    .element(page.getByText(/พบกระดาน 8 จังหวะ แต่ขาดไป 1/))
    .toBeInTheDocument()
  await page.getByRole('radio', { name: /Kaido/ }).click()
  // The names from the file follow the side, and can be changed.
  await expect.element(page.getByLabelText('ชื่อของคุณ')).toHaveValue('Rival')
  await page.getByLabelText('ชื่อคู่แข่ง').fill('Someone')
  await button('บันทึกรีเพลย์').click()
  await expect.element(page.getByText('opened')).toBeInTheDocument()
  expect(vi.mocked(saveReplay).mock.calls[0][0].names).toEqual([
    'Someone',
    'Rival',
  ])
  expect(vi.mocked(saveReplay).mock.calls[0][1]).toBe(1)
})

it('shows who played and which game it is, and lets the names change', async () => {
  const copy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue()
  vi.mocked(saveNames).mockResolvedValue()
  await show(<OwnReplay id='r1' />)
  await expect.element(page.getByText(/Army เจอ Rival/)).toBeInTheDocument()
  await expect
    .element(page.getByText('Rival', { exact: true }))
    .toBeInTheDocument()
  await button('#a690ddee').click()
  expect(copy).toHaveBeenCalledWith(summary.match_id)

  await button('ชื่อผู้เล่น').click()
  await page.getByLabelText('ชื่อคู่แข่ง').fill('Someone')
  await button('บันทึกชื่อ').click()
  await expect.element(page.getByText(/Army เจอ Someone/)).toBeInTheDocument()
  expect(saveNames).toHaveBeenCalledWith('r1', { me: 'Army', foe: 'Someone' })
})

it('steps through the game and keeps a note for each turn', async () => {
  await show(<OwnReplay id='r1' />)
  await button('จังหวะถัดไป').click()
  await button('จังหวะถัดไป').click()
  await expect
    .element(page.getByLabelText('เลื่อนดูเกม'))
    .toHaveTextContent('เรา: ลงตัวละคร Zoro')
  await expect.element(button(/^Zoro ตัวละครฝั่งเรา/)).toBeInTheDocument()
  // The list beside the board shows the card that was played.
  await expect
    .element(
      page
        .getByRole('region', { name: 'การเล่นในเทิร์นนี้' })
        .getByRole('button', { name: 'เรา: ลงตัวละคร Zoro' })
    )
    .toHaveAttribute('aria-current', 'step')

  await page.getByRole('tab', { name: 'โน้ต' }).click()
  await page.getByLabelText('โน้ตเทิร์น 1').fill('ลงเร็วไป')
  await button('เทิร์นถัดไป').click()
  await expect.element(page.getByLabelText('โน้ตเทิร์น 2')).toHaveValue('')
  expect(saveNotes).toHaveBeenCalledExactlyOnceWith('r1', { 1: 'ลงเร็วไป' })

  await userEvent.keyboard('{ArrowLeft}')
  await expect
    .element(page.getByLabelText('โน้ตเทิร์น 1'))
    .toHaveValue('ลงเร็วไป')

  await page.getByRole('tab', { name: 'สถิติ' }).click()
  await expect
    .element(page.getByRole('cell', { name: '+2000' }))
    .toBeInTheDocument()
})

it('plays the game by itself and stops for a note', async () => {
  await show(<OwnReplay id='r1' />)
  const place = page.getByRole('slider', { name: 'จังหวะ' })
  await page.getByLabelText('ความเร็ว').selectOptions('4')
  await button('เล่น').click()
  await expect.element(button('หยุด')).toBeInTheDocument()
  await expect.element(place).not.toHaveValue('0')
  await page.getByRole('tab', { name: 'โน้ต' }).click()
  await page.getByLabelText(/^โน้ตเทิร์น/).click()
  await expect.element(button('เล่น')).toBeInTheDocument()

  // It stops at the end, and starts over from there.
  await button('เล่น').click()
  await expect.element(button('จังหวะถัดไป'), { timeout: 8000 }).toBeDisabled()
  await page.getByLabelText('ความเร็ว').selectOptions('0.5')
  await button('เล่น').click()
  await expect.element(place).toHaveValue('0')
  await expect.element(button('หยุด')).toBeInTheDocument()
})

it('moves the cards only on a step to the next moment', async () => {
  // Slow enough that the copies are still on their way when we look.
  await show(<OwnReplay id='r1' />)
  await page.getByLabelText('ความเร็ว').selectOptions('0.5')
  const layer = page.getByTestId('board-motion')
  const copies = () => layer.element().children.length
  await button('จังหวะถัดไป').click()
  expect(copies()).toBe(0)
  await button('จังหวะถัดไป').click()
  expect(copies()).toBe(1)
  await expect.poll(copies, { timeout: 3000 }).toBe(0)
  await button('จังหวะก่อน').click()
  expect(copies()).toBe(0)

  // A copy that is on its way goes away with a jump.
  await button('จังหวะถัดไป').click()
  expect(copies()).toBe(1)
  await button('ต้นเทิร์นก่อน').click()
  expect(copies()).toBe(0)
})

it('shoots an arrow when a card attacks', async () => {
  await show(<OwnReplay id='r1' />)
  await page.getByLabelText('ความเร็ว').selectOptions('0.5')
  const arrow = page.getByTestId('flying-arrow')
  for (let i = 0; i < 3; i++) await button('จังหวะถัดไป').click()
  expect(arrow.elements()).toHaveLength(0)
  await button('จังหวะถัดไป').click()
  await expect.element(arrow).toBeInTheDocument()
  await expect.poll(() => arrow.elements().length, { timeout: 5000 }).toBe(0)
})

it('shows what could be picked and hides what we could not see', async () => {
  const { replay } = readHar(sampleHar())
  // The opponent picks one of two cards of their deck in our turn.
  replay.actions[1] = {
    player: 1,
    turn: 1,
    type: 'resolveDeckLook',
    cards: ['XX01-003'],
    choice: {
      from: 'deck',
      cards: ['XX01-002', 'XX01-003'],
      picked: [1],
      source: 'XX01-004',
    },
  }
  vi.mocked(fetchReplay).mockResolvedValue({
    ...summary,
    data: replay,
    notes: {},
    share_token: null,
  })
  await show(<OwnReplay id='r1' />)
  const popup = page.getByRole('region', { name: 'การ์ดที่เลือก' })
  await button('จังหวะถัดไป').click()
  expect(popup.elements()).toHaveLength(0)
  await button('จังหวะถัดไป').click()
  await expect.element(popup).toHaveTextContent('เทิร์นของเรา')
  await expect.element(popup).toHaveTextContent('คู่แข่งเลือกการ์ดจากเด็ค 1 ใบ')
  await expect.element(popup).toHaveTextContent('เอฟเฟกต์ของ Kaido')
  const options = popup.getByRole('listitem')
  await expect.element(options.nth(0)).toHaveTextContent('Zoro')
  await expect.element(options.nth(1)).toHaveTextContent('Usopp ถูกเลือก')
  await button('ปิดมือคู่แข่งและไลฟ์').click()
  await expect.element(options.nth(0)).toHaveTextContent('การ์ดคว่ำ')

  await button('ปิดการ์ดที่เลือก').click()
  expect(popup.elements()).toHaveLength(0)
  await button('จังหวะก่อน').click()
  await button('จังหวะถัดไป').click()
  await expect.element(popup).toBeInTheDocument()
})

it('puts the opponent at the bottom and leaves', async () => {
  await show(<OwnReplay id='r1' />)
  const top = (name: string) =>
    page
      .getByRole('region', { name, exact: true })
      .element()
      .getBoundingClientRect().top
  await expect.element(button('สลับฝั่ง')).toBeInTheDocument()
  expect(top('คู่แข่ง')).toBeLessThan(top('ฝั่งเรา'))
  await button('สลับฝั่ง').click()
  expect(top('คู่แข่ง')).toBeGreaterThan(top('ฝั่งเรา'))
  await expect.element(button('Zoro มือฝั่งเรา')).toBeInTheDocument()

  await page.getByRole('link', { name: 'ออกจากรีเพลย์' }).click()
  await expect.element(page.getByText('all replays')).toBeInTheDocument()
})

it('hides what the player could not see', async () => {
  await show(<OwnReplay id='r1' />)
  const hidden = button('Usopp มือคู่แข่ง')
  await expect.element(hidden).toBeInTheDocument()
  await button('ปิดมือคู่แข่งและไลฟ์').click()
  await expect.element(hidden).not.toBeInTheDocument()
  await expect.element(button('Zoro มือฝั่งเรา')).toBeInTheDocument()
})

it('makes a link and stops it', async () => {
  vi.mocked(setShared)
    .mockResolvedValueOnce('a-b-c-d-e')
    .mockResolvedValueOnce(null)
  await show(<OwnReplay id='r1' />)
  await button('แชร์').click()
  await button('สร้างลิงก์').click()
  await expect
    .element(page.getByLabelText('ลิงก์รีเพลย์'))
    .toHaveValue(`${window.location.origin}/replays/shared?token=a-b-c-d-e`)
  await button('หยุดแชร์').click()
  await expect.element(button('สร้างลิงก์')).toBeInTheDocument()
})

it('hides the details beside the board and shows them again', async () => {
  await show(<OwnReplay id='r1' />)
  const list = page.getByRole('region', { name: 'การเล่นในเทิร์นนี้' })
  await expect.element(list).toBeInTheDocument()
  await button('ซ่อนรายละเอียด').click()
  await expect.element(list).not.toBeInTheDocument()
  await button('แสดงรายละเอียด').click()
  await expect.element(list).toBeInTheDocument()
})

it('has no AI tab for a game that no AI played', async () => {
  await show(<OwnReplay id='r1' />)
  await expect.element(button('ซ่อนรายละเอียด')).toBeInTheDocument()
  expect(page.getByRole('tab', { name: 'AI เล่น' }).elements()).toHaveLength(0)
})

it('shows the game of the AI alone and beside the real one', async () => {
  const { replay } = readHar(sampleHar())
  const about = 'ชนะ 1 จาก 10 เกม'
  vi.mocked(fetchReplay).mockResolvedValue({
    ...summary,
    data: {
      ...replay,
      ai: { replay: { ...replay, winner: 0 }, notes: { 1: 'รีบตี' }, about },
    },
    notes: {},
    share_token: null,
  })
  await show(<OwnReplay id='r1' />)
  await expect.element(page.getByText(/· แพ้/)).toBeInTheDocument()
  await page.getByRole('tab', { name: 'AI เล่น' }).click()
  await expect.element(page.getByText(/· ชนะ/)).toBeInTheDocument()
  await expect.element(page.getByText(about)).toBeInTheDocument()
  await page.getByRole('tab', { name: 'โน้ต' }).click()
  await expect.element(page.getByText('รีบตี')).toBeInTheDocument()

  await page.getByRole('tab', { name: 'แยกจอ' }).click()
  const real = page.getByRole('region', { name: 'เกมจริง' })
  const ai = page.getByRole('region', { name: 'AI เล่น' })
  await button('เทิร์นถัดไป').click()
  await expect.element(real).toHaveTextContent('จบเกมในเทิร์น 2')
  await expect.element(ai).toHaveTextContent('จบเกมในเทิร์น 2')
  const box = (half: typeof real) => half.element().getBoundingClientRect()
  expect(box(real).right).toBeLessThanOrEqual(box(ai).left)
  await button('ซ่อนรายละเอียด').click()
  expect(page.getByRole('tab', { name: 'สถิติ' }).elements()).toHaveLength(0)
})
