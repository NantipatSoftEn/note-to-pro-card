import { type Combo } from './combos'

/** How the deck plays against one opposing deck. */
export type Matchup = {
  id: string
  name: string
  /**
   * The private or shared deck that stands for the opponent. Missing in matchups that
   * were added from a Leader. The deck may have been deleted since.
   */
  deckId?: string
  /** The Leader to show without that deck. Empty when it had none. */
  leaderId: string
  /** The turn order to choose, once decided. */
  turn: 'first' | 'second' | null
  /** Cards to look for in the opening hand. */
  keep: string
  watch: string
  plan: string
  /** Boards for this opponent, which can also hold its cards. */
  combos: Combo[]
}

/** The turn orders and their labels. */
export const MATCHUP_TURNS = [
  ['first', 'เล่นก่อน'],
  ['second', 'เล่นหลัง'],
] as const

/** The headings of a plan: key, label and what to write there. */
export const MATCHUP_FIELDS = [
  ['keep', 'การ์ดที่ควรเก็บ', 'มือเปิดแบบไหนควรเก็บ'],
  ['watch', 'สิ่งที่ต้องระวัง', 'การ์ดหรือจังหวะอันตรายของเขา'],
  ['plan', 'แผนการเล่น', 'เล่นอย่างไรให้ชนะเด็คนี้'],
] as const

export const newMatchup = (
  name: string,
  leaderId: string,
  deckId?: string
): Matchup => ({
  id: crypto.randomUUID(),
  name,
  leaderId,
  ...(deckId && { deckId }),
  turn: null,
  keep: '',
  watch: '',
  plan: '',
  combos: [],
})
