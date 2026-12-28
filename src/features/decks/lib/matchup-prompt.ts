import { type Deck } from '@/stores/collection-store'
import { type Card } from '@/features/cards/data/card'
import { MATCHUP_FIELDS, MATCHUP_TURNS, type Matchup } from '../data/matchups'
import { deckRows, deckSize } from '../data/rules'

function cardText(id: string, card: Card | undefined): string {
  if (!card) return `${id} (ไม่มีข้อมูลการ์ด)`
  const facts = [
    card.type,
    card.colors.join('/'),
    card.life !== null && `Life ${card.life}`,
    card.cost !== null && `Cost ${card.cost}`,
    card.power !== null && `Power ${card.power}`,
    card.counter !== null && `Counter +${card.counter}`,
    card.attribute,
    card.traits,
  ].filter(Boolean)
  const effect =
    card.effect === null
      ? 'ไม่มีข้อมูลเอฟเฟกต์'
      : card.effect.replace(/\s+/g, ' ').trim() || 'ไม่มีเอฟเฟกต์'
  return `${id} ${card.name} | ${facts.join(' | ')}\n  ${effect}`
}

export function deckText(
  title: string,
  deck: Pick<Deck, 'name' | 'leaderId' | 'cards'>,
  byId: Map<string, Card>
): string {
  const { leaderId } = deck
  return [
    `## ${title}: ${deck.name} (${deckSize(deck)} ใบ)`,
    leaderId
      ? `ลีดเดอร์: ${cardText(leaderId, byId.get(leaderId))}`
      : 'ลีดเดอร์: ยังไม่ได้เลือก',
    ...deckRows(deck, byId).map(
      ({ id, copies, card }) => `${copies}x ${cardText(id, card)}`
    ),
  ].join('\n')
}

/** A question for an AI chat: both decks, and how to play against the second. */
export function matchupPrompt(
  mine: Deck,
  foe: Deck,
  matchup: Matchup,
  byId: Map<string, Card>
): string {
  const turn = MATCHUP_TURNS.find(([value]) => value === matchup.turn)
  const notes = [
    ...(turn ? [`- ลำดับการเล่น: ${turn[1]}`] : []),
    ...MATCHUP_FIELDS.flatMap(([key, label]) => {
      const text = matchup[key].trim()
      return text ? [`- ${label}: ${text}`] : []
    }),
  ]

  return [
    'คุณเป็นผู้เล่น One Piece Card Game ระดับแข่งขัน ช่วยวิเคราะห์ว่าเด็คของฉันต้องเล่นอย่างไรเพื่อสู้กับเด็คของคู่แข่ง',
    deckText('เด็คของฉัน', mine, byId),
    deckText('เด็คของคู่แข่ง', foe, byId),
    ...(notes.length
      ? [
          `## แผนที่ฉันจดไว้\n${notes.join('\n')}\nช่วยบอกด้วยว่าส่วนไหนดีแล้ว และส่วนไหนควรแก้`,
        ]
      : []),
    [
      '## วิธีตอบ',
      'ตอบเป็นภาษาไทย แยกตามหัวข้อนี้',
      `1. ลำดับการเล่น: ควร${MATCHUP_TURNS.map(([, label]) => label).join('หรือ')} เพราะอะไร`,
      ...MATCHUP_FIELDS.map(
        ([, label, hint], index) => `${index + 2}. ${label}: ${hint}`
      ),
      'ยึดเอฟเฟกต์ตามข้อความด้านบนเท่านั้น อย่าเดาเอฟเฟกต์เอง และเมื่อพูดถึงการ์ดให้บอกชื่อพร้อมรหัส',
    ].join('\n'),
  ].join('\n\n')
}
