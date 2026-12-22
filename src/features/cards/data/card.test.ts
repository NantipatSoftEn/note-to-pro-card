import { describe, expect, it } from 'vitest'
import {
  type ApiCard,
  type CatalogRow,
  catalogCard,
  emptyFilters,
  filterCards,
  isSpoiler,
  sortCards,
  toCard,
} from './card'

const raw: ApiCard = {
  card_name: 'Monkey.D.Luffy (012) (Parallel)',
  card_text: "[Rush]  This card has been officially errata'd.",
  card_set_id: 'ST01-012',
  card_color: 'Red Green',
  card_type: 'Character',
  card_cost: '5',
  card_power: '6000',
  counter_amount: 0,
  life: 'NULL',
  sub_types: 'Straw Hat Crew / Supernovas',
  attribute: 'Strike',
  rarity: 'SR',
  set_id: 'ST-01',
  set_name: 'Starter Deck 1',
}

describe('toCard', () => {
  it('normalises an API card', () => {
    expect(toCard(raw)).toMatchObject({
      id: 'ST01-012',
      name: 'Monkey.D.Luffy',
      colors: ['Red', 'Green'],
      cost: 5,
      power: 6000,
      counter: null,
      life: null,
      setId: 'ST01',
      effect: '[Rush]',
    })
  })

  it('keeps parentheses that belong to the name', () => {
    expect(toCard({ ...raw, card_name: 'Mr.0(Crocodile) (001)' })?.name).toBe(
      'Mr.0(Crocodile)'
    )
    expect(toCard({ ...raw, card_name: 'Brook - ST01-011' })?.name).toBe(
      'Brook'
    )
  })

  it('skips types the deck builder does not use', () => {
    expect(toCard({ ...raw, card_type: 'DON!!' })).toBeNull()
  })
})

it('filterCards matches every word and filter', () => {
  const card = toCard(raw)!
  const match = (change: object) =>
    filterCards([card], { ...emptyFilters, ...change }).length
  expect(match({ query: 'luffy straw' })).toBe(1)
  expect(match({ query: 'luffy marine' })).toBe(0)
  expect(match({ query: 'ลูฟี่ หมวกฟาง' })).toBe(1)
  expect(match({ query: 'โซโล' })).toBe(0)
  expect(match({ color: 'Green', type: 'Character', set: 'ST01' })).toBe(1)
  expect(match({ color: 'Blue' })).toBe(0)
  expect(match({ cost: '5', counter: '0' })).toBe(1)
  expect(match({ cost: '4' })).toBe(0)
  expect(match({ counter: '1000' })).toBe(0)
})

it('sortCards orders by cost or power without changing the input', () => {
  const card = toCard(raw)!
  const cards = [
    { ...card, id: 'A-1', cost: 3, power: 1000 },
    { ...card, id: 'A-2', cost: 1, power: 5000 },
    { ...card, id: 'A-3', cost: null, power: null },
  ]
  const ids = (sort: 'id' | 'cost' | 'power') =>
    sortCards(cards, sort).map((c) => c.id)
  expect(ids('cost')).toEqual(['A-2', 'A-1', 'A-3'])
  expect(ids('power')).toEqual(['A-2', 'A-1', 'A-3'])
  expect(ids('id')).toEqual(['A-1', 'A-2', 'A-3'])
})

const row: CatalogRow = {
  id: 'ST01-012',
  name: 'Monkey.D.Luffy',
  type: 'Character',
  colors: ['Red'],
  cost: 5,
  power: 6000,
  counter: null,
  life: null,
  attribute: '',
  traits: 'Straw Hat Crew',
  rarity: 'SR',
  set_id: 'ST01',
  set_name: '',
  image_url: 'https://example.com/small.webp',
  image_full_url: 'https://example.com/full.webp',
  release_date: '2027-01-29',
}

describe('catalogCard', () => {
  it('takes effect text and missing fields from the API card', () => {
    expect(catalogCard(row, toCard(raw)!)).toMatchObject({
      colors: ['Red'],
      effect: '[Rush]',
      attribute: 'Strike',
      setName: 'Starter Deck 1',
      imageUrl: 'https://example.com/small.webp',
    })
  })

  it('marks the effect as unknown without an API card', () => {
    const card = catalogCard(row)
    expect(card.effect).toBeNull()
    expect(
      filterCards([card], { ...emptyFilters, query: 'null' })
    ).toHaveLength(0)
  })
})

it('isSpoiler is true until the release date', () => {
  const card = catalogCard(row)
  expect(isSpoiler(card, new Date(2027, 0, 28, 23, 59))).toBe(true)
  expect(isSpoiler(card, new Date(2027, 0, 29))).toBe(false)
  expect(isSpoiler(catalogCard({ ...row, release_date: null }))).toBe(false)
})
