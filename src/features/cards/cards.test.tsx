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
