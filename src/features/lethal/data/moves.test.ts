import { expect, it } from 'vitest'
import { cardMoves, donMoves } from './moves'
import { newPiece, newPuzzle, type Piece, type Side } from './puzzle'

const piece = (id: string, don = 0): Piece => ({
  ...newPiece('X', { don }),
  id,
})
const side = (part: Partial<Side>): Side => ({
  ...newPuzzle('').foe,
  ...part,
})

it('finds where every card went', () => {
  const before = {
    me: side({
      hand: [piece('played'), piece('kept')],
      trash: [piece('back')],
    }),
    foe: side({ characters: [piece('beaten')] }),
  }
  const after = {
    me: side({
      hand: [piece('kept'), piece('drawn')],
      characters: [piece('played')],
    }),
    foe: side({ trash: [piece('beaten')] }),
  }
  const moves = cardMoves(before, after, new Map())
  expect(
    moves.map(
      ({ id, from, to }) =>
        `${id} ${from.owner} ${from.zone} ${to.owner} ${to.zone}`
    )
  ).toEqual([
    'played me hand me characters',
    'drawn me deck me hand',
    'beaten foe characters foe trash',
    'back me trash me deck',
  ])
})

it('remembers a Life card that is turned over before it goes on', () => {
  const seen = new Map()
  const full = { me: side({}), foe: side({ life: [piece('a')] }) }
  const turned = { me: side({}), foe: side({}) }
  const taken = { me: side({}), foe: side({ hand: [piece('a')] }) }
  expect(cardMoves(full, turned, seen)).toEqual([])
  expect(cardMoves(turned, taken, seen)).toEqual([
    {
      id: 'a',
      from: { owner: 'foe', zone: 'life' },
      to: { owner: 'foe', zone: 'hand' },
    },
  ])
  expect(seen.size).toBe(0)
})

it('tells given, returned and new DON!! cards apart', () => {
  const before = side({ leader: [piece('l', 1)], don: 3 })
  expect(donMoves(before, side({ leader: [piece('l', 3)], don: 1 }))).toEqual({
    given: ['l', 'l'],
    returned: [],
    drawn: 0,
  })
  expect(donMoves(before, side({ leader: [piece('l')], don: 6 }))).toEqual({
    given: [],
    returned: ['l'],
    drawn: 2,
  })
  // A card that leaves the field gives its DON!! cards back.
  expect(donMoves(before, side({ don: 3, restedDon: 1 }))).toEqual({
    given: [],
    returned: ['l'],
    drawn: 0,
  })
})
