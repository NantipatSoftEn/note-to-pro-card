import { expect, it } from 'vitest'
import { type Card } from '@/features/cards/data/card'
import { countValues, facetText, findCards } from './facets'

const card = (id: string, part: Partial<Card> = {}): Card => ({
  id,
  name: 'Nami',
  type: 'Character',
  colors: ['Blue'],
  cost: 1,
  power: 2000,
  counter: 1000,
  life: null,
  attribute: 'Special',
  traits: 'Navy',
  rarity: 'C',
  setId: id.split('-')[0],
  setName: '',
  effect: null,
  ...part,
})

const blocker = card('OP01-001', { effect: '[Blocker] (Rest this card.)' })
const big = card('OP01-002', { cost: 12, counter: null, colors: ['Red'] })
const both = card('OP02-003', { colors: ['Red', 'Blue'], cost: 2 })
const cards = [blocker, big, both]
const ids = (found: Card[]) => found.map((item) => item.id)

it('findCards takes any value within a filter and needs every filter', () => {
  expect(ids(findCards(cards, '', {}))).toHaveLength(3)
  expect(ids(findCards(cards, '', { cost: ['1', '10'] }))).toEqual([
    'OP01-001',
    'OP01-002',
  ])
  expect(ids(findCards(cards, '', { color: ['Red'], set: ['OP02'] }))).toEqual([
    'OP02-003',
  ])
  expect(ids(findCards(cards, '', { keyword: ['Blocker'] }))).toEqual([
    'OP01-001',
  ])
  expect(ids(findCards(cards, 'nami op02', { color: [] }))).toEqual([
    'OP02-003',
  ])
})

it('countValues counts copies, in order', () => {
  const rows = [
    { card: big, copies: 4 },
    { card: both, copies: 3 },
  ]
  expect([...countValues(rows, 'cost')]).toEqual([
    ['2', 3],
    ['10', 4],
  ])
  expect([...countValues(rows, 'color')]).toEqual([
    ['Red', 7],
    ['Blue', 3],
  ])
  expect([...countValues(rows, 'counter')]).toEqual([
    ['1000', 3],
    ['0', 4],
  ])
  expect(facetText('cost', '10')).toBe('10+')
})

it('finds and counts cards by what their effect does', () => {
  const draws = card('OP01-004', { effect: '[On Play] Draw 2 cards.' })
  const kills = card('OP01-005', {
    effect: "[On Play] Draw 1 card and K.O. up to 1 of your opponent's Stages.",
  })
  expect(
    ids(findCards([...cards, draws, kills], '', { effect: ['ko', 'draw'] }))
  ).toEqual(['OP01-004', 'OP01-005'])
  expect([
    ...countValues(
      [
        { card: draws, copies: 4 },
        { card: kills, copies: 2 },
      ],
      'effect'
    ),
  ]).toEqual([
    ['draw', 6],
    ['ko', 2],
  ])
})
