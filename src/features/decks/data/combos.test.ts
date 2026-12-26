import { describe, expect, it } from 'vitest'
import {
  addCard,
  addDon,
  addFrame,
  addLink,
  copyItems,
  donBox,
  donSpots,
  type Combo,
  freeSpot,
  linkEnds,
  lockedIds,
  moveItems,
  newCombo,
  pasteItems,
  removeItems,
  settleDons,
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

describe('copy and paste', () => {
  const view = { x: -100, y: -100, width: 800, height: 600 }
  const full: Combo = {
    ...combo,
    notes: [{ id: 'n', text: 't', x: 0, y: 300 }],
  }

  it('takes the content of a box, and arrows only with both cards', () => {
    const framed = addFrame(full, 'f', {
      x: -9,
      y: -9,
      width: 220,
      height: 220,
    })
    const clip = copyItems(framed, ['f'])
    expect(clip.cards.map(({ id }) => id)).toEqual(['a'])
    expect(clip.links).toEqual([])
    expect(copyItems(full, ['a', 'b']).links).toHaveLength(1)
  })

  it('pastes new items beside the first ones, each time further away', () => {
    const clip = copyItems(full, ['a', 'b'])
    const once = pasteItems(full, clip, view)
    const [, , a, b] = once.combo.cards
    expect([a.x, a.y, b.x]).toEqual([40, 40, 340])
    expect(once.combo.links[1]).toMatchObject({ from: a.id, to: b.id })
    expect(once.combo.links[1].id).not.toBe('l')
    expect(once.ids).toEqual([a.id, b.id])
    const twice = pasteItems(once.combo, clip, view)
    expect(twice.combo.cards[4].x).toBe(80)
  })

  it('pastes in sight, and never into a locked box', () => {
    const clip = copyItems(full, ['a'])
    const away = { x: 5000, y: 5000, width: 800, height: 600 }
    expect(pasteItems(newCombo('b'), clip, away).box).toMatchObject({
      x: 5340,
      y: 5216,
    })
    const locked = updateItem(
      addFrame(full, 'f', { x: -9, y: -9, width: 250, height: 250 }),
      'f',
      { locked: true }
    )
    const pasted = pasteItems(locked, copyItems(locked, ['f']), view)
    expect(lockedIds(pasted.combo)).toEqual(new Set(['f', 'a']))
  })
})

describe('DON!! piles', () => {
  const board = addDon(combo, { x: 20, y: 20 }, 'd')
  const placeOf = ({ dons }: Combo) => dons?.map(({ x, y, on }) => [x, y, on])

  it('go with the card they are placed on, until they are taken off', () => {
    expect(placeOf(board)).toEqual([[20, 20, 'a']])
    const moved = moveItems(board, [{ id: 'a', position: { x: 50, y: 10 } }])
    expect(placeOf(moved)).toEqual([[70, 30, 'a']])
    const pulled = settleDons(
      moveItems(moved, [{ id: 'd', position: { x: 70, y: 400 } }]),
      ['d']
    )
    expect(placeOf(pulled)).toEqual([[70, 400, undefined]])
    expect(removeItems(board, ['a']).dons).toEqual([])
    expect(removeItems(pulled, ['a']).dons).toHaveLength(1)
  })

  it('follow a card in a group box once, and are locked with it', () => {
    const box = { x: -10, y: -10, width: 220, height: 300 }
    const framed = addFrame(board, 'f', box)
    const moved = moveItems(framed, [{ id: 'f', position: { x: 30, y: -10 } }])
    expect(placeOf(moved)).toEqual([[60, 20, 'a']])
    const locked = updateItem(framed, 'f', { locked: true })
    expect(lockedIds(locked)).toEqual(new Set(['f', 'a', 'd']))
  })

  it('are copied with their card', () => {
    const view = { x: -100, y: -100, width: 800, height: 600 }
    const pasted = pasteItems(board, copyItems(board, ['a']), view).combo
    expect(placeOf(pasted)?.[1]).toEqual([60, 60, pasted.cards[2].id])
  })

  it('grow with their number and turn when rested', () => {
    const don = { x: 0, y: 0, count: 3, rested: false }
    expect(donSpots(don)).toHaveLength(3)
    expect(donBox(don)).toEqual({ x: 0, y: 0, width: 88, height: 84 })
    expect(donBox({ ...don, rested: true })).toMatchObject({
      width: 112,
      height: 60,
    })
  })
})
