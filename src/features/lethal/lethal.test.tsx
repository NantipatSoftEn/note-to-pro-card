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
import { useCollection } from '@/stores/collection-store'
import { type CatalogRow } from '@/features/cards/data/card'
import { fetchCatalog, fetchEffects } from '@/features/cards/data/card-api'
import { newPuzzle } from './data/puzzle'
import { PuzzleEditor } from './edit-puzzle'
import { PuzzlePage } from './play-puzzle'

vi.mock('@/components/layout/header', () => ({
  Header: ({ children }: { children: React.ReactNode }) => children,
}))
vi.mock(import('@/features/cards/data/card-api'), async (original) => ({
  ...(await original()),
  fetchCatalog: vi.fn(),
  fetchEffects: vi.fn(),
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

beforeEach(async () => {
  await page.viewport(1400, 1000)
  useCollection.setState({ puzzles: [] })
  vi.mocked(fetchCatalog).mockResolvedValue([
    row('XX01-001', { name: 'Luffy', type: 'Leader', counter: null }),
    row('XX01-002', { name: 'Zoro' }),
    row('XX01-003', { name: 'Usopp', counter: 2000 }),
  ])
  vi.mocked(fetchEffects).mockResolvedValue({
    'XX01-002': '[Rush] (This card can attack.)',
  })
})

const button = (name: string | RegExp) =>
  page.getByRole('button', { name, exact: true })

it('sets up a puzzle, wins it, and keeps the moves as the answer', async () => {
  const puzzle = newPuzzle('ทดสอบ')
  useCollection.getState().savePuzzle(puzzle)
  const stored = () => useCollection.getState().puzzles[0]
  function Pages() {
    const saved = useCollection((state) => state.puzzles[0])
    return (
      <>
        <PuzzleEditor puzzle={saved} />
        <PuzzlePage
          puzzle={saved}
          onSolution={(solution) =>
            useCollection.getState().savePuzzle({ ...saved, solution })
          }
        />
      </>
    )
  }
  const root = createRootRoute({ component: Pages })
  const router = createRouter({
    routeTree: root.addChildren([
      createRoute({ getParentRoute: () => root, path: '/' }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>
  )

  // A place for one card closes the list by itself.
  await userEvent.click(button('ใส่ลีดเดอร์ฝั่งเรา'))
  await userEvent.click(button('ใส่ Luffy XX01-001'))
  await userEvent.click(button('ใส่มือฝั่งเรา'))
  await userEvent.click(button('ใส่ Zoro XX01-002'))
  await userEvent.click(button('เสร็จ'))
  await userEvent.click(button('ใส่มือคู่แข่ง'))
  await userEvent.click(button('ใส่ Usopp XX01-003'))
  await userEvent.click(button('เสร็จ'))
  // The game starts with the last card, so the leader goes in last.
  await userEvent.click(button('ใส่ลีดเดอร์คู่แข่ง'))
  await userEvent.click(button('ใส่ Luffy XX01-001'))
  expect(stored().foe.hand).toHaveLength(1)

  const game = page.getByRole('main')
  const inGame = (name: string | RegExp) => game.getByRole('button', { name })
  // Two attacks against one counter. The first draws it out.
  await userEvent.click(inGame(/^Luffy ลีดเดอร์ฝั่งเรา/))
  await userEvent.click(inGame(/^Luffy ลีดเดอร์คู่แข่ง .*เป็นเป้าได้/))
  await userEvent.click(button('ให้คู่แข่งรับ'))
  await expect
    .element(page.getByRole('dialog').getByText('คู่แข่งใช้ Usopp'))
    .toBeVisible()
  await userEvent.click(button('ดูผลการตี'))

  // The second goes by dragging: a card from the hand, DON!!, the attack.
  const mat = game.getByRole('region', { name: 'ฝั่งเรา', exact: true })
  await userEvent.dragAndDrop(inGame(/^Zoro มือฝั่งเรา/), mat)
  const zoro = inGame(/^Zoro ตัวละครฝั่งเรา/)
  await userEvent.dragAndDrop(inGame(/^DON!! ฝั่งเรา/), zoro)
  await expect.element(inGame(/^Zoro ตัวละครฝั่งเรา พลัง 6000/)).toBeVisible()
  // Raised power is green, and power as printed is not.
  await expect.element(zoro.getByText('6000')).toHaveClass('bg-green-700')
  await expect
    .element(
      inGame(/^Luffy ลีดเดอร์ฝั่งเรา/)
        .getByText('5000')
        .last()
    )
    .not.toHaveClass('bg-green-700')
  await userEvent.dragAndDrop(zoro, inGame(/^Luffy ลีดเดอร์คู่แข่ง/))
  await userEvent.click(button('ให้คู่แข่งรับ'))
  await userEvent.click(button('ดูผลการตี'))
  await expect.element(game.getByText('ปิดเกมสำเร็จ')).toBeVisible()

  await userEvent.click(inGame('เก็บเป็นเฉลย'))
  expect(stored().solution).toHaveLength(7)
  await userEvent.click(inGame('ย้อนกลับ'))
  expect(game.getByText('ปิดเกมสำเร็จ').elements()).toHaveLength(0)

  // Another card makes the answer out of date.
  await userEvent.click(button('ใส่ไลฟ์คู่แข่ง'))
  await userEvent.click(button('ใส่การ์ดไม่ระบุ'))
  expect(stored().solution).toEqual([])
})
