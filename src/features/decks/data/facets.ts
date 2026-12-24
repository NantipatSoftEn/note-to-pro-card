import {
  type Card,
  CARD_COLORS,
  CARD_TYPES,
  type CardColor,
  type CardType,
  colorLabel,
  typeLabel,
} from '@/features/cards/data/card'
import {
  EFFECT_KINDS,
  effectKindLabel,
  effectKinds,
} from '@/features/cards/data/effect-kinds'
import { hasTrigger } from '@/features/cards/data/effect-thai'
import { knownTraits, thaiName, thaiTraits } from '@/features/cards/data/thai'

type Facet = {
  label: string
  /** The values a card has. It matches when one of them is picked. */
  values: (card: Card) => string[]
  /** Text of a value. Without it, the value itself is shown. */
  text?: (value: string) => string
  /** Fixed order of the values. Without it, numbers and names are sorted. */
  order?: readonly string[]
}

const KEYWORDS: Record<string, string> = {
  Blocker: 'บล็อกเกอร์',
  Rush: 'รัช',
  'Double Attack': 'ดับเบิลแอทแทค',
  Banish: 'แบนิช',
  Unblockable: 'บล็อกไม่ได้',
  Trigger: 'ทริกเกอร์',
}

function keywords({ effect }: Card): string[] {
  if (!effect) return []
  return Object.keys(KEYWORDS).filter((keyword) =>
    keyword === 'Trigger'
      ? hasTrigger(effect)
      : new RegExp(String.raw`\[${keyword}\b`, 'i').test(effect)
  )
}

const some = (value: string | number | null): string[] =>
  value === null || value === '' ? [] : [String(value)]

/** What cards can be filtered and counted by, in the order of the filters. */
export const FACETS = {
  color: {
    label: 'สี',
    values: (card) => card.colors,
    text: (value) => colorLabel[value as CardColor],
    order: CARD_COLORS,
  },
  type: {
    label: 'ชนิด',
    values: (card) => [card.type],
    text: (value) => typeLabel[value as CardType],
    order: CARD_TYPES,
  },
  cost: {
    label: 'คอสต์',
    values: (card) => some(card.cost === null ? null : Math.min(card.cost, 10)),
    text: (value) => (value === '10' ? '10+' : value),
  },
  power: { label: 'พลัง', values: (card) => some(card.power) },
  attribute: {
    label: 'คุณสมบัติ',
    values: (card) => card.attribute.split(/[/\s]+/).filter(Boolean),
  },
  rarity: { label: 'ความหายาก', values: (card) => some(card.rarity) },
  counter: {
    label: 'เคาน์เตอร์',
    values: (card) => [String(card.counter ?? 0)],
    text: (value) => (value === '0' ? 'ไม่มีเคาน์เตอร์' : `+${value}`),
    order: ['1000', '2000', '0'],
  },
  keyword: {
    label: 'คีย์เวิร์ด',
    values: keywords,
    text: (value) => KEYWORDS[value],
    order: Object.keys(KEYWORDS),
  },
  effect: {
    label: 'เอฟเฟกต์',
    values: effectKinds,
    text: effectKindLabel,
    order: EFFECT_KINDS,
  },
  trait: {
    label: 'เผ่า',
    values: (card) => knownTraits(card.traits),
    text: (value) => thaiTraits(value) ?? value,
  },
  set: { label: 'ชุด', values: (card) => some(card.setId) },
} satisfies Record<string, Facet>

export type FacetKey = keyof typeof FACETS
export const FACET_KEYS = Object.keys(FACETS) as FacetKey[]
export type Picks = Partial<Record<FacetKey, string[]>>

const facet = (key: FacetKey): Facet => FACETS[key]

export const facetText = (key: FacetKey, value: string): string =>
  facet(key).text?.(value) ?? value

export const hasValue = (card: Card, key: FacetKey, value: string): boolean =>
  facet(key).values(card).includes(value)

/** Each value the cards have, with the number of cards that have it. */
export function countValues(
  cards: Iterable<{ card: Card; copies: number }>,
  key: FacetKey
): Map<string, number> {
  const { values, order } = facet(key)
  const counts = new Map<string, number>()
  for (const { card, copies } of cards)
    for (const value of values(card))
      counts.set(value, (counts.get(value) ?? 0) + copies)
  return new Map(
    [...counts].sort(([a], [b]) =>
      order
        ? order.indexOf(a) - order.indexOf(b)
        : a.localeCompare(b, 'en', { numeric: true })
    )
  )
}

/** Cards that contain every word and match every filter that has a pick. */
export function findCards(cards: Card[], query: string, picks: Picks): Card[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const active = FACET_KEYS.filter((key) => picks[key]?.length)
  return cards.filter((card) => {
    if (
      !active.every((key) =>
        picks[key]?.some((value) => hasValue(card, key, value))
      )
    )
      return false
    if (words.length === 0) return true
    const text =
      `${card.id} ${card.name} ${card.traits} ${card.effect ?? ''} ${thaiName(card.name) ?? ''} ${thaiTraits(card.traits) ?? ''}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
}
