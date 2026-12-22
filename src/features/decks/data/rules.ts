import { type Deck } from '@/stores/collection-store'
import { type Card } from '@/features/cards/data/card'

export const DECK_SIZE = 50
export const MAX_COPIES = 4

/**
 * From the official banned and restricted list, effective 27 November 2026.
 * Check the page for changes and update the lists together with the date.
 */
export const BAN_LIST = {
  url: 'https://en.onepiece-cardgame.com/rules/restriction',
  effective: '27 พ.ย. 2026',
  banned: [
    'OP06-047',
    'OP03-040',
    'OP06-086',
    'ST10-001',
    'OP06-116',
    'OP14-020',
  ],
  bannedPairs: [
    ['OP07-115', 'EB04-058'],
    ['OP11-040', 'OP11-067'],
    ['OP11-040', 'OP08-069'],
    ['EB05-001', 'OP13-001'],
    ['EB05-001', 'OP01-002'],
  ],
}

export type DeckIssue = { level: 'error' | 'warning'; text: string }

export function deckSize(deck: Pick<Deck, 'cards'>): number {
  return Object.values(deck.cards).reduce((sum, copies) => sum + copies, 0)
}

export function maxCopies(card: Card | undefined): number {
  return card && /any number of this card/i.test(card.effect)
    ? DECK_SIZE
    : MAX_COPIES
}

/** A multicolor card needs every one of its colors on the Leader. */
export function matchesLeader(card: Card, leader: Card | undefined): boolean {
  return !leader || card.colors.every((color) => leader.colors.includes(color))
}

export function checkDeck(deck: Deck, byId: Map<string, Card>): DeckIssue[] {
  const issues: DeckIssue[] = []
  const error = (text: string) => issues.push({ level: 'error', text })
  const warning = (text: string) => issues.push({ level: 'warning', text })
  const label = (id: string) => {
    const name = byId.get(id)?.name
    return name ? `${name} (${id})` : id
  }

  const leader = deck.leaderId ? byId.get(deck.leaderId) : undefined
  if (!deck.leaderId) error('ยังไม่ได้เลือกลีดเดอร์')
  if (leader && /cannot include [^.]*in your deck/i.test(leader.effect)) {
    warning(
      'ลีดเดอร์ใบนี้มีข้อห้ามเรื่องการ์ดในเด็ค ซึ่งเว็บยังตรวจให้ไม่ได้ อ่านเอฟเฟกต์ลีดเดอร์ประกอบ'
    )
  }

  const size = deckSize(deck)
  if (size !== DECK_SIZE) {
    error(
      size < DECK_SIZE
        ? `ขาดอีก ${DECK_SIZE - size} ใบ (ต้องมี ${DECK_SIZE} ใบพอดี)`
        : `เกินมา ${size - DECK_SIZE} ใบ (ต้องมี ${DECK_SIZE} ใบพอดี)`
    )
  }

  let unknown = 0
  for (const [id, copies] of Object.entries(deck.cards)) {
    const card = byId.get(id)
    if (!card) {
      unknown++
      continue
    }
    if (card.type === 'Leader')
      error(`${label(id)} เป็นลีดเดอร์ ใส่ในเด็คไม่ได้`)
    if (!matchesLeader(card, leader)) error(`${label(id)} สีไม่ตรงกับลีดเดอร์`)
    if (copies > maxCopies(card))
      error(`${label(id)} ใส่ได้ไม่เกิน ${maxCopies(card)} ใบ`)
  }
  if (unknown > 0)
    warning(`มีการ์ด ${unknown} แบบที่ยังไม่มีข้อมูล จึงตรวจสีและจำนวนไม่ได้`)

  const used = new Set(Object.keys(deck.cards))
  if (deck.leaderId) used.add(deck.leaderId)
  for (const id of BAN_LIST.banned) {
    if (used.has(id)) error(`${label(id)} ถูกแบนในทัวร์นาเมนต์ทางการ`)
  }
  for (const [a, b] of BAN_LIST.bannedPairs) {
    if (used.has(a) && used.has(b))
      error(`${label(a)} กับ ${label(b)} ห้ามอยู่ในเด็คเดียวกัน`)
  }
  return issues
}

/** Number of cards at each cost. The last bucket holds that cost and above. */
export function costCurve(deck: Deck, byId: Map<string, Card>): number[] {
  const curve = Array.from({ length: 11 }, () => 0)
  for (const [id, copies] of Object.entries(deck.cards)) {
    const cost = byId.get(id)?.cost
    if (cost != null) curve[Math.min(cost, 10)] += copies
  }
  return curve
}

export function toDeckList(deck: Deck): string {
  const rows = Object.entries(deck.cards)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, copies]) => `${copies}x${id}`)
  return [...(deck.leaderId ? [`1x${deck.leaderId}`] : []), ...rows].join('\n')
}

/** Reads rows such as "4xOP01-016" or "4 OP01-016 Nami". */
export function parseDeckList(
  text: string,
  byId: Map<string, Card>
): Pick<Deck, 'leaderId' | 'cards'> {
  let leaderId: string | null = null
  const cards: Record<string, number> = {}
  for (const row of text.split('\n')) {
    const match = row.match(/^\s*(\d+)\s*x?\s*([A-Z]+\d*-\d+)\b/i)
    if (!match) continue
    const id = match[2].toUpperCase()
    const copies = Math.min(Number(match[1]), DECK_SIZE)
    if (byId.get(id)?.type === 'Leader') leaderId = id
    else if (copies > 0) cards[id] = (cards[id] ?? 0) + copies
  }
  return { leaderId, cards }
}
