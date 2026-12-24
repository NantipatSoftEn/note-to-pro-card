import { expect, it } from 'vitest'
import { EFFECT_KINDS, effectKinds } from './effect-kinds'
import effects from './effects.json'

const kindsOf = (effect: string | null) => effectKinds({ effect })
const ofCard = (id: string) =>
  kindsOf((effects as Record<string, string>)[id] ?? null)

it('tells a Character sent under the deck from the rest of a search', () => {
  expect(ofCard('OP05-051')).toEqual(['bottom'])
  // Costs a discard first, which is also something it does.
  expect(ofCard('OP06-043')).toContain('bottom')
  expect(ofCard('OP01-016')).toEqual(['search'])
})

it('counts a discard from either hand', () => {
  expect(ofCard('OP02-059')).toEqual(
    expect.arrayContaining(['draw', 'discard'])
  )
  expect(ofCard('OP01-102')).toContain('discard')
  // The opponent puts cards from their hand under their deck.
  expect(ofCard('OP07-047')).toContain('discard')
})

it('reads power and DON!! texts that lost their minus sign', () => {
  expect(
    kindsOf("Give up to 1 of your opponent's Characters 2000 power.")
  ).toEqual(['minusPower'])
  expect(kindsOf('[On Play] DON!! 1: Draw 1 card.')).toEqual([
    'draw',
    'donReturn',
  ])
})

it('does not count conditions, limits and reminder text', () => {
  expect(kindsOf('[DON!! x1] [On K.O.] Draw 1 card.')).toEqual(['draw'])
  expect(
    kindsOf('[Blocker] (You may rest this card, then draw 1 card.)')
  ).toEqual([])
  expect(kindsOf('Then, you cannot draw cards during this turn.')).toEqual([])
  expect(kindsOf("This Character cannot be K.O.'d by effects.")).toEqual([
    'protect',
  ])
  expect(kindsOf(null)).toEqual([])
})

it('finds real cards for every kind', () => {
  const found = new Set(Object.values(effects).flatMap(kindsOf))
  expect(EFFECT_KINDS.filter((kind) => !found.has(kind))).toEqual([])
})
