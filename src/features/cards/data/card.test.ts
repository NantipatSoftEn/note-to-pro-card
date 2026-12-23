import { describe, expect, it } from 'vitest'
import {
  type CatalogRow,
  catalogCard,
  emptyFilters,
  filterCards,
  isSpoiler,
  sortCards,
} from './card'

const row: CatalogRow = {
  id: 'ST01-012',
  name: 'Monkey.D.Luffy',
  type: 'Character',
  colors: ['Red', 'Green'],
  cost: 5,
  power: 6000,
  counter: null,
  life: null,
  attribute: '',
  traits: 'Straw Hat Crew / Supernovas',
  rarity: 'SR',
  set_id: 'ST01',
  set_name: '',
  image_url: 'https://example.com/small.webp',
  image_full_url: 'https://example.com/full.webp',
  release_date: '2027-01-29',
}

it('filterCards matches every word and filter', () => {
  const card = catalogCard(row, '[Rush]')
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
  expect(match({ traits: ['Navy', 'Supernovas'] })).toBe(1)
  expect(match({ traits: ['Navy'] })).toBe(0)
})

it('filterCards keeps the cards that lack a picture or a Thai effect', () => {
  const cards = [catalogCard(row), catalogCard({ ...row, id: 'P-004' })]
  const missing = {
    picture: new Set(['P-004']),
    thaiEffect: new Set<string>(),
  }
  const ids = (what: 'picture' | 'thaiEffect') =>
    filterCards(cards, { ...emptyFilters, missing: what }, missing).map(
      (card) => card.id
    )
  expect(ids('picture')).toEqual(['P-004'])
  expect(ids('thaiEffect')).toEqual([])
})

it('sortCards orders by cost or power without changing the input', () => {
  const card = catalogCard(row, '[Rush]')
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

describe('catalogCard', () => {
  it('adds the effect text to the row', () => {
    expect(catalogCard(row, '[Rush]')).toMatchObject({
      colors: ['Red', 'Green'],
      effect: '[Rush]',
      imageUrl: 'https://example.com/small.webp',
    })
    // An empty text means that the card has no effect.
    expect(catalogCard(row, '').effect).toBe('')
  })

  it('marks the effect as unknown without a text', () => {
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
