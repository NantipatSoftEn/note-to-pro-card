import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { expect, it, onTestFinished } from 'vitest'
import { render } from 'vitest-browser-react'
import { type Card } from '../data/card'
import { CardFace } from './card-face'

const BUCKET = '/storage/v1/object/public/card-pictures/'
const card: Card = {
  id: 'OP01-016',
  name: 'Nami',
  type: 'Character',
  colors: ['Red'],
  cost: 1,
  power: 2000,
  counter: 1000,
  life: null,
  attribute: 'Special',
  traits: 'Straw Hat Crew',
  rarity: 'R',
  setId: 'OP01',
  setName: 'Romance Dawn',
  effect: null,
}

/** Renders a card and lists each address its picture was asked from. */
async function watchAddresses(imageUrl: string) {
  const seen: string[] = []
  const observer = new MutationObserver(() => {
    const url = document.querySelector('img')?.getAttribute('src')
    if (url && url !== seen.at(-1)) seen.push(url)
  })
  observer.observe(document.body, {
    attributes: true,
    childList: true,
    subtree: true,
  })
  onTestFinished(() => observer.disconnect())
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <CardFace card={{ ...card, imageUrl }} />
    </QueryClientProvider>
  )
  return seen
}
const picture = () => document.querySelector('img')

it('asks for the small picture first, then the large one', async () => {
  const seen = await watchAddresses(`${BUCKET}none.webp`)
  await expect
    .poll(() => seen)
    .toEqual([`${BUCKET}small/none.webp`, `${BUCKET}none.webp`])
  // Neither works, so the card with numbers takes over.
  await expect.poll(picture).toBeNull()
})

it('leaves the pictures of other sites alone', async () => {
  const seen = await watchAddresses('/other/none.webp')
  await expect.poll(() => seen).toEqual(['/other/none.webp'])
  await expect.poll(picture).toBeNull()
  expect(seen).toHaveLength(1)
})
