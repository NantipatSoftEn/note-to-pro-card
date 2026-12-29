import { expect, it } from 'vitest'
import { choiceOf, readChoice } from './choice'

const empty = { deck: [], trash: [], hand: [], life: [] }
const board = {
  players: {
    0: { ...empty, hand: ['a', 'b', 'c'] },
    1: { ...empty, trash: ['t1', 't2', 't3'] },
  },
}
const code = (id: string) => id.toUpperCase()

it('keeps what could be picked from the deck, also when nothing was', () => {
  const view = {
    ...board,
    pendingDeckLook: {
      player: 0,
      code: 'SRC',
      lookedAtInstanceIds: ['x', 'y', 'z'],
      candidateInstanceIds: ['y'],
    },
  }
  const look = { type: 'resolveDeckLook', player: 0 } as const
  expect(readChoice(look, ['y'], view, code)).toEqual({
    from: 'deck',
    cards: ['X', 'Y', 'Z'],
    picked: [1],
    source: 'SRC',
  })
  expect(readChoice(look, [], view, code)?.picked).toEqual([])
})

it('tells a search of the trash from one of the deck', () => {
  const view = {
    ...board,
    pendingDeckSearch: { player: 1, candidateInstanceIds: ['t1', 't3'] },
  }
  expect(
    readChoice({ type: 'resolveDeckSearch', player: 1 }, ['t3'], view, code)
  ).toEqual({ from: 'trash', cards: ['T1', 'T3'], picked: [1] })
})

it('shows the whole hand for a discard, and nothing for a refusal', () => {
  const view = { ...board, pendingActivationCost: { player: 0, code: 'SRC' } }
  const cost = { type: 'resolveActivationCost', player: 0 } as const
  expect(readChoice(cost, ['b'], view, code)).toMatchObject({
    from: 'hand',
    cards: ['A', 'B', 'C'],
    picked: [1],
  })
  expect(readChoice(cost, [], view, code)).toBeUndefined()
})

it('leaves out targets on the field and plain plays', () => {
  const view = {
    ...board,
    pendingEffect: { player: 0, legalTargets: ['field1'] },
  }
  expect(
    readChoice({ type: 'chooseTargets', player: 0 }, ['field1'], view, code)
  ).toBeUndefined()
  expect(
    readChoice({ type: 'playCharacter', player: 0 }, ['a'], board, code)
  ).toBeUndefined()
})

it('shows at least what was picked in an older replay', () => {
  const old = {
    player: 0,
    turn: 1,
    type: 'resolveDiscard',
    cards: ['A'],
  } as const
  expect(choiceOf({ ...old, cards: ['A'] })).toEqual({
    from: 'hand',
    cards: ['A'],
    picked: [0],
  })
  expect(
    choiceOf({ ...old, type: 'playCharacter', cards: ['A'] })
  ).toBeUndefined()
})
