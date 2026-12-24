import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { Cards } from '.'
import { type CatalogRow } from './data/card'
import { fetchCatalog, fetchEffects } from './data/card-api'
import { explainEffect } from './data/effect-thai'

vi.mock('@/components/layout/header', () => ({ Header: () => null }))
vi.mock(import('./data/card-api'), async (original) => ({
  ...(await original()),
  fetchCatalog: vi.fn(),
}))

const karoo: CatalogRow = {
  id: 'OP18-001',
  name: 'Karoo',
  type: 'Leader',
  colors: ['Red', 'Blue'],
  cost: null,
  power: 5000,
  counter: null,
  life: 4,
  attribute: 'Strike',
  traits: 'Animal Alabasta',
  rarity: 'L',
  set_id: 'OP18',
  set_name: 'The Dominance of God',
  image_url: null,
  image_full_url: null,
  release_date: null,
}

it('shows the Thai effect of a card without calling another site', async () => {
  vi.mocked(fetchCatalog).mockResolvedValue([karoo])
  const request = vi.spyOn(window, 'fetch')
  const { getByRole, getByText } = await render(
    <QueryClientProvider client={new QueryClient()}>
      <Cards />
    </QueryClientProvider>
  )
  await userEvent.click(getByRole('button', { name: /Karoo/ }).first())
  await expect.element(getByText(/ได้รัช/)).toBeInTheDocument()
  await expect.element(getByText(/จั่ว 1 ใบ/)).toBeInTheDocument()
  expect(
    request.mock.calls.filter(([url]) => String(url).includes('optcgapi'))
  ).toEqual([])
})

it('filters by a click on the overview and by several types', async () => {
  vi.mocked(fetchCatalog).mockResolvedValue([
    { ...karoo, image_url: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' },
    // Not released, so it has neither a picture nor an effect.
    {
      ...karoo,
      id: 'EB99-001',
      name: 'Smoker',
      colors: ['Red'],
      traits: 'Navy',
    },
  ])
  const { getByRole, getByText } = await render(
    <QueryClientProvider client={new QueryClient()}>
      <Cards />
    </QueryClientProvider>
  )
  const tile = (name: RegExp) => getByRole('button', { name })
  await expect.element(tile(/^การ์ดทั้งหมด 2$/)).toBeInTheDocument()
  await expect.element(tile(/^แดง 2$/)).toBeInTheDocument()
  await expect.element(tile(/^น้ำเงิน 1$/)).toBeInTheDocument()
  await expect.element(tile(/^ยังไม่มีเอฟเฟกต์ภาษาไทย 1$/)).toBeInTheDocument()

  await userEvent.click(tile(/^ยังไม่มีรูป 1$/))
  await expect.element(getByText('พบ 1 ใบ')).toBeInTheDocument()
  await expect.element(getByText('EB99-001')).toBeInTheDocument()

  // The numbers follow the filters.
  await expect.element(tile(/^น้ำเงิน 0$/)).toBeInTheDocument()
  await userEvent.click(tile(/^การ์ดที่ตรงตัวกรอง 1 จาก 2/))
  await userEvent.click(tile(/^กรองตามเผ่า/))
  await userEvent.click(getByRole('option', { name: /Navy/ }))
  await expect.element(getByText('พบ 1 ใบ')).toBeInTheDocument()
  await userEvent.click(getByRole('option', { name: /Alabasta/ }))
  await expect.element(getByText('พบ 2 ใบ')).toBeInTheDocument()
})

it('filters the library by what an effect does', async () => {
  vi.mocked(fetchCatalog).mockResolvedValue([
    karoo,
    { ...karoo, id: 'ZZ99-001' },
  ])
  const { getByRole, getByText } = await render(
    <QueryClientProvider client={new QueryClient()}>
      <Cards />
    </QueryClientProvider>
  )
  await expect.element(getByText('พบ 2 ใบ')).toBeInTheDocument()
  await userEvent.click(getByRole('button', { name: /^กรองตามเอฟเฟกต์/ }))
  await userEvent.click(getByRole('option', { name: /จั่วการ์ด/ }))
  await expect.element(getByText('พบ 1 ใบ')).toBeInTheDocument()
})

it('has a Thai text for every effect that ships with the site', async () => {
  const effects = await fetchEffects()
  const untranslated = Object.entries(effects).filter(([, effect]) =>
    explainEffect(effect).some((block) =>
      block.lines.some((line) => !line.translated)
    )
  )
  expect(Object.keys(effects).length).toBeGreaterThan(2900)
  expect(untranslated).toEqual([])
})

it('shows a Thai version of a card under the mouse', async () => {
  vi.mocked(fetchCatalog).mockResolvedValue([karoo])
  const { getByRole } = await render(
    <QueryClientProvider client={new QueryClient()}>
      <Cards />
    </QueryClientProvider>
  )
  const card = getByRole('button', { name: /Karoo/ }).first()
  await userEvent.hover(card)
  const popup = () => document.querySelector('[data-slot=hover-card-content]')
  await expect.poll(() => popup()?.textContent).toContain('จั่ว 1 ใบ')
  expect(popup()?.textContent).toContain('เทิร์นละครั้ง')
  await userEvent.hover(getByRole('heading', { name: 'คลังการ์ด' }))
  await expect.poll(popup).toBeNull()
})
