import { expect, it } from 'vitest'
import {
  addCard,
  addLink,
  type Combo,
  freeSpot,
  linkEnds,
  newCombo,
  removeItems,
} from './combos'

const card = (id: string, x = 0) => ({
  id,
  cardId: 'OP01-001',
  x,
  y: 0,
  key: false,
})
const combo: Combo = {
  ...newCombo('a'),
  cards: [card('a'), card('b', 300)],
  links: [{ id: 'l', from: 'a', to: 'b', text: 'draw' }],
}

it('addLink keeps one arrow for two cards and turns it with its text', () => {
  const turned = addLink(combo, { id: 'm', from: 'b', to: 'a' })
  expect(turned.links).toEqual([{ id: 'm', from: 'b', to: 'a', text: 'draw' }])
  expect(addLink(combo, { id: 'm', from: 'a', to: 'a' })).toBe(combo)
})

it('removeItems takes the arrows of a removed card with it', () => {
  const left = removeItems(combo, ['a'])
  expect(left.cards.map(({ id }) => id)).toEqual(['b'])
  expect(left.links).toEqual([])
})

it('freeSpot never puts a card on another one', () => {
  const view = { x: 0, y: 0, width: 500, height: 400 }
  let board = newCombo('a')
  for (let i = 0; i < 5; i++)
    board = addCard(board, 'OP01-001', freeSpot(board, view))
  const spots = board.cards.map(({ x, y }) => `${x},${y}`)
  expect(new Set(spots).size).toBe(5)
})

it('linkEnds runs from edge to edge', () => {
  const size = { width: 100, height: 100 }
  expect(linkEnds({ x: 0, y: 0, ...size }, { x: 300, y: 0, ...size })).toEqual([
    { x: 100, y: 50 },
    { x: 300, y: 50 },
  ])
})
