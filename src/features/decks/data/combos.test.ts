import { describe, expect, it } from 'vitest'
import {
  addCard,
  addFrame,
  addLink,
  type Combo,
  freeSpot,
  linkEnds,
  lockedIds,
  moveItems,
  newCombo,
  removeItems,
  updateItem,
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

describe('group boxes', () => {
  // Around card a only.
  const framed = addFrame(combo, 'f', {
    x: -10,
    y: -10,
    width: 220,
    height: 300,
  })
  const xOf = (board: Combo) => board.cards.map(({ x }) => x)
  const move = (board: Combo, x: number) =>
    moveItems(board, [{ id: 'f', position: { x, y: -10 } }])

  it('takes along what is inside, and nothing it passes over', () => {
    expect(xOf(move(framed, 40))).toEqual([50, 300])
    // A drag names its cards at the start, also once b is inside too.
    const passed = moveItems(
      updateItem(framed, 'b', { x: 60 }),
      [{ id: 'f', position: { x: 40, y: -10 } }],
      ['a']
    )
    expect(xOf(passed)).toEqual([50, 60])
  })

  it('leaves a locked box inside it where it is', () => {
    const outer = { x: -50, y: -50, width: 800, height: 500 }
    const locked = updateItem(addFrame(framed, 'g', outer), 'f', {
      locked: true,
    })
    expect(lockedIds(locked)).toEqual(new Set(['f', 'a']))
    const moved = moveItems(locked, [{ id: 'g', position: { x: 0, y: -50 } }])
    expect(xOf(moved)).toEqual([0, 350])
    expect(moved.frames?.map(({ x }) => x)).toEqual([-10, 0])
  })

  it('keeps the cards when the box is removed', () => {
    const left = removeItems(framed, ['f'])
    expect(left.frames).toEqual([])
    expect(left.cards).toHaveLength(2)
  })
})
