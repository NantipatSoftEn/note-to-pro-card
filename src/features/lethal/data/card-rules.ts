import { type Card } from '@/features/cards/data/card'
import { type Keyword, type Owner, type Piece, type Zone } from './puzzle'

export type Cards = Map<string, Card>

const KEYWORD_TEXT: Record<Keyword, string> = {
  blocker: 'Blocker',
  rush: 'Rush',
  rushCharacter: 'Rush: Character',
  doubleAttack: 'Double Attack',
  banish: 'Banish',
  unblockable: 'Unblockable',
}
export const keywordLabel: Record<Keyword, string> = {
  ...KEYWORD_TEXT,
  rushCharacter: 'Rush ตีได้แค่ตัวละคร',
}

const ANY_KEYWORD = `\\[(?:${Object.values(KEYWORD_TEXT).join('|')})\\]`
/** Keywords that open a sentence belong to the card without a condition. */
const OWN_KEYWORDS = new RegExp(
  `(?:^|[.\\n])\\s*((?:${ANY_KEYWORD}\\s*)+)`,
  'g'
)

/** Whether the card's own text gives it the keyword, with its DON!! cards. */
function printsKeyword(effect: string, keyword: Keyword, don: number) {
  const tag = `[${KEYWORD_TEXT[keyword]}]`
  if (!effect.includes(tag)) return false
  const text = effect.replace(/\([^)]*\)/g, '')
  for (const [, tags] of text.matchAll(OWN_KEYWORDS))
    if (tags.includes(tag)) return true
  for (const [, needed, gained] of text.matchAll(
    /\[DON!! x(\d+)\]\s*This Character gains (\[[^\]]+\])\s*(?:\.|$)/g
  ))
    if (gained === tag && don >= Number(needed)) return true
  return false
}

export const hasKeyword = (piece: Piece, cards: Cards, keyword: Keyword) =>
  piece.keywords[keyword] ??
  printsKeyword(cards.get(piece.cardId)?.effect ?? '', keyword, piece.don)

/** The power now. It is always our turn, so only our DON!! cards add to it. */
export const powerOf = (piece: Piece, cards: Cards, owner: Owner) =>
  (cards.get(piece.cardId)?.power ?? 0) +
  piece.power +
  (owner === 'me' ? piece.don * 1000 : 0)

export const fitsZone = (card: Card, zone: Zone) =>
  zone === 'leader'
    ? card.type === 'Leader'
    : zone === 'characters'
      ? card.type === 'Character'
      : zone === 'stage'
        ? card.type === 'Stage'
        : card.type !== 'Leader'

export const hasTrigger = (card: Card | undefined) =>
  card?.effect?.includes('[Trigger]') ?? false

export type PowerEvent = {
  power: number
  /** Lasts for the turn, not only for the battle. */
  wholeTurn: boolean
  leaderOnly: boolean
  /** Other cards from the hand that it costs. */
  discard: 0 | 1
  /** Whether it does more, which the player has to carry out. */
  more: boolean
}

const POWER_EVENT =
  /^(You may trash 1 card from your hand:\s*)?(Up to 1 of your Leader or (?:up to 1 of your )?Characters?(?: cards?)?|Up to 1 of your Leader|Your Leader) gains \+(\d+) power during this (battle|turn)\.?(.*)$/is

const counterText = (card: Card | undefined) =>
  card?.type === 'Event'
    ? card.effect?.split('[Counter]')[1]?.split('[Trigger]')[0].trim()
    : undefined

export const isCounterEvent = (card: Card | undefined) =>
  counterText(card) !== undefined

/** A counter event that simply adds power, which the defender can use alone. */
export function powerEvent(card: Card | undefined): PowerEvent | null {
  const match = counterText(card)?.match(POWER_EVENT)
  if (!match) return null
  const [, discard, receiver, power, lasts, rest] = match
  return {
    power: Number(power),
    wholeTurn: lasts.toLowerCase() === 'turn',
    leaderOnly: !/character/i.test(receiver),
    discard: discard ? 1 : 0,
    more: rest.trim() !== '',
  }
}
