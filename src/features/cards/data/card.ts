import { thaiName, thaiTraits } from './thai'

export const CARD_COLORS = [
  'Red',
  'Green',
  'Blue',
  'Purple',
  'Black',
  'Yellow',
] as const
export type CardColor = (typeof CARD_COLORS)[number]

export const CARD_TYPES = ['Leader', 'Character', 'Event', 'Stage'] as const
export type CardType = (typeof CARD_TYPES)[number]

export type Card = {
  /** Card number, e.g. OP01-016. Every printing of a card shares it. */
  id: string
  name: string
  type: CardType
  colors: CardColor[]
  cost: number | null
  power: number | null
  counter: number | null
  life: number | null
  attribute: string
  traits: string
  rarity: string
  setId: string
  setName: string
  /** English effect text. Empty without an effect, null when not known. */
  effect: string | null
  imageUrl?: string | null
  imageFullUrl?: string | null
  /** ISO date, known only for cards that were added before their release. */
  releaseDate?: string | null
  custom?: boolean
  /** When a custom card was last saved. */
  updatedAt?: number
}

export const colorLabel: Record<CardColor, string> = {
  Red: 'แดง',
  Green: 'เขียว',
  Blue: 'น้ำเงิน',
  Purple: 'ม่วง',
  Black: 'ดำ',
  Yellow: 'เหลือง',
}

export const colorHex: Record<CardColor, string> = {
  Red: '#c93a3a',
  Green: '#2f8f5b',
  Blue: '#2f78b7',
  Purple: '#7d4fa3',
  Black: '#3b3f46',
  Yellow: '#d9a919',
}

export const typeLabel: Record<CardType, string> = {
  Leader: 'ลีดเดอร์',
  Character: 'ตัวละคร',
  Event: 'อีเวนต์',
  Stage: 'สเตจ',
}

/** One printing as returned by optcgapi.com. */
export type ApiCard = {
  card_name: string
  card_text: string | null
  card_set_id: string
  card_color: string | null
  card_type: string | null
  card_cost: string | number | null
  card_power: string | number | null
  counter_amount: string | number | null
  life: string | number | null
  sub_types: string | null
  attribute: string | null
  rarity: string | null
  set_id: string
  set_name: string
}

function toNumber(value: string | number | null): number | null {
  if (value === null || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

function toText(value: string | null): string {
  return !value || value === 'NULL' ? '' : value.trim()
}

/** Drops suffixes: "Nami (016) (Parallel)" and "Brook - ST01-011". */
function cleanName(name: string): string {
  return name
    .replace(/(\s+\([^()]*\)|\s+\[[^\]]*\]|\s+-\s+[A-Z]+\d*-\d{3})+$/, '')
    .trim()
}

export function toCard(raw: ApiCard): Card | null {
  const type = CARD_TYPES.find((t) => t === raw.card_type)
  if (!type || !raw.card_set_id) return null
  return {
    // Some promos carry a printing suffix, such as P-029_r1.
    id: raw.card_set_id.split('_')[0],
    name: cleanName(raw.card_name),
    type,
    colors: CARD_COLORS.filter((color) => raw.card_color?.includes(color)),
    cost: toNumber(raw.card_cost),
    power: toNumber(raw.card_power),
    counter: toNumber(raw.counter_amount) || null,
    life: toNumber(raw.life),
    attribute: toText(raw.attribute),
    traits: toText(raw.sub_types),
    rarity: toText(raw.rarity),
    setId: raw.card_set_id.split('-')[0],
    setName: raw.set_name,
    effect: toText(raw.card_text)
      .replace(/\s*This card has been officially errata'd\.?/gi, '')
      .trim(),
  }
}

/** Keeps the first printing of each card number, sorted by number. */
export function uniqueCards(cards: Card[]): Card[] {
  const byId = new Map<string, Card>()
  for (const card of cards) {
    if (!byId.has(card.id)) byId.set(card.id, card)
  }
  return [...byId.values()].sort((a, b) => a.id.localeCompare(b.id))
}

/** A row of the `cards.catalog` table. */
export type CatalogRow = {
  id: string
  name: string
  type: CardType
  colors: CardColor[]
  cost: number | null
  power: number | null
  counter: number | null
  life: number | null
  attribute: string
  traits: string
  rarity: string
  set_id: string
  set_name: string
  image_url: string | null
  image_full_url: string | null
  release_date: string | null
}

/** Joins a catalog row with the API's card, which has the effect text. */
export function catalogCard(row: CatalogRow, apiCard?: Card): Card {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    colors: row.colors,
    cost: row.cost,
    power: row.power,
    counter: row.counter,
    life: row.life,
    // Some rows were imported from a file without these two.
    attribute: row.attribute || (apiCard?.attribute ?? ''),
    setName: row.set_name || (apiCard?.setName ?? ''),
    traits: row.traits,
    rarity: row.rarity,
    setId: row.set_id,
    effect: apiCard?.effect ?? null,
    imageUrl: row.image_url,
    imageFullUrl: row.image_full_url,
    releaseDate: row.release_date,
  }
}

export function isSpoiler(card: Card, now = new Date()): boolean {
  if (!card.releaseDate) return false
  const [year, month, day] = card.releaseDate.split('-').map(Number)
  return now < new Date(year, month - 1, day)
}

export type CardFilters = {
  query: string
  set: string
  color: CardColor | 'all'
  type: CardType | 'all'
  /** A cost, where 10 also covers every higher cost. */
  cost: string
  /** A counter value, where 0 means no counter. */
  counter: string
}

export const emptyFilters: CardFilters = {
  query: '',
  set: 'all',
  color: 'all',
  type: 'all',
  cost: 'all',
  counter: 'all',
}

export function filterCards(cards: Card[], filters: CardFilters): Card[] {
  const words = filters.query.toLowerCase().split(/\s+/).filter(Boolean)
  return cards.filter((card) => {
    if (filters.set !== 'all' && card.setId !== filters.set) return false
    if (filters.type !== 'all' && card.type !== filters.type) return false
    if (filters.color !== 'all' && !card.colors.includes(filters.color))
      return false
    if (
      filters.cost !== 'all' &&
      (card.cost === null || Math.min(card.cost, 10) !== Number(filters.cost))
    )
      return false
    if (
      filters.counter !== 'all' &&
      (card.type !== 'Character' ||
        (card.counter ?? 0) !== Number(filters.counter))
    )
      return false
    const text =
      `${card.id} ${card.name} ${card.traits} ${card.effect ?? ''} ${thaiName(card.name) ?? ''} ${thaiTraits(card.traits) ?? ''}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}

export const CARD_SORTS = {
  id: 'รหัส',
  cost: 'คอสต์น้อยไปมาก',
  power: 'พลังมากไปน้อย',
} as const
export type CardSort = keyof typeof CARD_SORTS

export function sortCards(cards: Card[], sort: CardSort): Card[] {
  const byId = (a: Card, b: Card) => a.id.localeCompare(b.id)
  if (sort === 'cost')
    return [...cards].sort(
      (a, b) => (a.cost ?? 99) - (b.cost ?? 99) || byId(a, b)
    )
  if (sort === 'power')
    return [...cards].sort(
      (a, b) => (b.power ?? -1) - (a.power ?? -1) || byId(a, b)
    )
  return cards
}
