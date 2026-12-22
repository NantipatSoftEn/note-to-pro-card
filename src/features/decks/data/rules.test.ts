import { describe, expect, it } from 'vitest'
import { type Deck } from '@/stores/collection-store'
import { type Card } from '@/features/cards/data/card'
import {
  checkDeck,
  costCurve,
  deckStats,
  parseDeckList,
  toCardParam,
  toDeckList,
} from './rules'

const card = (id: string, change: Partial<Card> = {}): Card => ({
  id,
  name: id,
  type: 'Character',
  colors: ['Red'],
  cost: 1,
  power: 1000,
  counter: 1000,
  life: null,
  attribute: '',
  traits: '',
  rarity: 'C',
  setId: 'OP01',
  setName: '',
  effect: '',
  ...change,
})

const fillers = Array.from({ length: 13 }, (_, i) => card(`OP01-1${i + 10}`))
const byId = new Map(
  [
    card('OP01-001', { type: 'Leader' }),
    card('OP01-002', { type: 'Leader', colors: ['Red', 'Green'] }),
    card('EB05-001'),
    card('OP06-116'),
    card('OP01-040', { colors: ['Green'], cost: 12 }),
    card('OP01-075', {
      effect: 'You may have any number of this card in your deck.',
    }),
    ...fillers,
  ].map((c) => [c.id, c])
)
const legal = Object.fromEntries(fillers.map((c, i) => [c.id, i < 12 ? 4 : 2]))
const deck = (change: Partial<Deck> = {}): Deck => ({
  id: 'd',
  name: '',
  leaderId: 'OP01-001',
  cards: legal,
  note: '',
  updatedAt: 0,
  ...change,
})
const texts = (d: Deck) => checkDeck(d, byId).map((issue) => issue.text)

describe('checkDeck', () => {
  it('accepts a legal deck', () => expect(texts(deck())).toEqual([]))

  it('reports a missing leader and a short deck', () => {
    expect(texts(deck({ leaderId: null, cards: {} }))).toEqual([
      'ยังไม่ได้เลือกลีดเดอร์',
      'ขาดอีก 50 ใบ (ต้องมี 50 ใบพอดี)',
    ])
  })

  it('reports color, copy and ban problems', () => {
    const found = texts(
      deck({ cards: { 'OP01-040': 4, 'OP01-110': 45, 'OP06-116': 1 } })
    ).join('\n')
    expect(found).toContain('OP01-040 (OP01-040) สีไม่ตรงกับลีดเดอร์')
    expect(found).toContain('OP01-110 (OP01-110) ใส่ได้ไม่เกิน 4 ใบ')
    expect(found).toContain('OP06-116 (OP06-116) ถูกแบน')
  })

  it('reports a banned pair that includes the leader', () => {
    const cards = { ...legal, 'EB05-001': 1, 'OP01-110': 3 }
    expect(texts(deck({ leaderId: 'OP01-002', cards }))).toEqual([
      'EB05-001 (EB05-001) กับ OP01-002 (OP01-002) ห้ามอยู่ในเด็คเดียวกัน',
    ])
  })

  it('allows any number of a card whose text says so', () => {
    expect(texts(deck({ cards: { 'OP01-075': 50 } }))).toEqual([])
  })
})

it('costCurve groups cost 10 and above', () => {
  const curve = costCurve(deck({ cards: { 'OP01-040': 3 } }), byId)
  expect(curve[10]).toBe(3)
})

it('a deck list survives export and import', () => {
  const { leaderId, cards } = deck()
  expect(parseDeckList(toDeckList(deck()), byId)).toEqual({ leaderId, cards })
  expect(parseDeckList('4 OP01-040 Nami\nhello', byId).cards).toEqual({
    'OP01-040': 4,
  })
})

it('a share link keeps every card', () => {
  expect(parseDeckList(toCardParam(deck()), new Map()).cards).toEqual(legal)
})

it('deckStats counts copies, and only real Triggers', () => {
  const cards = new Map(
    [
      card('A-001', {
        counter: 2000,
        cost: 1,
        effect: '[Trigger] Draw 1 card.',
      }),
      card('A-002', {
        cost: 4,
        effect: '[On Play] Trash 1 card with a [Trigger] from your hand.',
      }),
      card('A-003', { type: 'Event', counter: null, cost: 1 }),
    ].map((c) => [c.id, c])
  )
  const stats = deckStats(
    { cards: { 'A-001': 4, 'A-002': 2, 'A-003': 2 } },
    cards
  )
  expect(stats).toEqual({
    characters: 6,
    events: 2,
    stages: 0,
    counter2000: 4,
    counter1000: 2,
    triggers: 4,
    averageCost: 1.75,
  })
})
