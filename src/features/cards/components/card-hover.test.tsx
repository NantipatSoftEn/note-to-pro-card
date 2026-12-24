import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/styles/index.css'
import { expect, it, vi } from 'vitest'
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

/** Presses with a finger, as a browser reports it. */
function touch(target: Element, type: string, x = 20, y = 20) {
  target.dispatchEvent(
    new PointerEvent(type, {
      pointerType: 'touch',
      isPrimary: true,
      bubbles: true,
      clientX: x,
      clientY: y,
    })
  )
}
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))

async function renderCard() {
  const onClick = vi.fn()
  const { rerender } = await render(cardButton(onClick))
  const button = page.getByRole('button', { name: 'Karoo' }).element()
  return {
    button: button as HTMLElement,
    onClick,
    hide: () => rerender(cardButton(onClick, true)),
    show: () => rerender(cardButton(onClick)),
  }
}
function cardButton(onClick: () => void, hidden = false) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <CardHover card={card} hidden={hidden}>
        <button type='button' onClick={onClick}>
          Karoo
        </button>
      </CardHover>
    </QueryClientProvider>
  )
}
const heldCard = page.getByRole('dialog', { name: 'การ์ดไทย Karoo' })

it('opens when a finger is held and closes with a tap', async () => {
  const { button, onClick } = await renderCard()
  touch(button, 'pointerdown')
  await expect.element(heldCard).toBeVisible()
  touch(button, 'pointerup')
  button.click()
  // Some browsers give that click to what now lies under the finger.
  ;(heldCard.element() as HTMLElement).click()
  // Letting go neither closes it nor counts as a tap on the card.
  await expect.element(heldCard).toBeVisible()
  expect(onClick).not.toHaveBeenCalled()

  await heldCard.click()
  await expect.element(heldCard).not.toBeInTheDocument()
  expect(onClick).not.toHaveBeenCalled()
  touch(button, 'pointerdown')
  touch(button, 'pointerup')
  button.click()
  expect(onClick).toHaveBeenCalledOnce()
})

it('stays closed after a short tap or a scroll', async () => {
  const { button, onClick } = await renderCard()
  touch(button, 'pointerdown')
  touch(button, 'pointerup')
  button.click()
  expect(onClick).toHaveBeenCalledOnce()
  touch(button, 'pointerdown')
  touch(button, 'pointermove', 20, 60)
  await pause(600)
  expect(heldCard.query()).toBeNull()
})

it('closes for good when the held card is dragged away', async () => {
  const { button, hide, show } = await renderCard()
  touch(button, 'pointerdown')
  await expect.element(heldCard).toBeVisible()
  await hide()
  expect(heldCard.query()).toBeNull()
  await show()
  expect(heldCard.query()).toBeNull()
})
