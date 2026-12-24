import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/styles/index.css'
import { expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { type Card } from '../data/card'
import { CardHover } from './card-hover'

const card: Card = {
  id: 'XX01-001',
  name: 'Karoo',
  type: 'Character',
  colors: ['Blue'],
  cost: 1,
  power: 1000,
  counter: null,
  life: null,
  attribute: '',
  traits: '',
  rarity: 'C',
  setId: 'XX01',
  setName: '',
  effect: '[On Play] Draw 1 card.',
}

it('lets the mouse through to what lies under the large card', async () => {
  await page.viewport(1000, 800)
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <CardHover card={card}>
        <button type='button'>Karoo</button>
      </CardHover>
    </QueryClientProvider>
  )
  await userEvent.hover(page.getByRole('button', { name: 'Karoo' }))
  const popup = () => document.querySelector('[data-slot=hover-card-content]')
  await expect.poll(popup).not.toBeNull()

  const { left, top, width, height } = popup()!.getBoundingClientRect()
  const under = document.elementFromPoint(left + width / 2, top + height / 2)
  expect(under).not.toBeNull()
  expect(under!.closest('[data-radix-popper-content-wrapper]')).toBeNull()
})
