import { expect, it } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { useCollection } from '@/stores/collection-store'
import { RenameDeck } from './rename-deck'

function Example({ id }: { id: string }) {
  const deck = useCollection((state) => state.decks.find((d) => d.id === id))
  return deck ? <RenameDeck deck={deck} /> : null
}

it('RenameDeck saves a new name and keeps the old one when emptied', async () => {
  const id = useCollection.getState().createDeck({ name: 'Old' })
  const name = () =>
    useCollection.getState().decks.find((deck) => deck.id === id)?.name
  const { getByRole } = await render(<Example id={id} />)

  await userEvent.click(getByRole('button', { name: 'แก้ชื่อเด็ค Old' }))
  await userEvent.fill(getByRole('textbox'), '  Red Zoro ')
  await userEvent.keyboard('{Enter}')
  await expect.poll(name).toBe('Red Zoro')

  await userEvent.click(getByRole('button', { name: 'แก้ชื่อเด็ค Red Zoro' }))
  await expect.element(getByRole('textbox')).toHaveValue('Red Zoro')
  await userEvent.fill(getByRole('textbox'), ' ')
  await userEvent.click(getByRole('button', { name: 'บันทึกชื่อ' }))
  await expect.poll(() => getByRole('textbox').elements().length).toBe(0)
  expect(name()).toBe('Red Zoro')
})
