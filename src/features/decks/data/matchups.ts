import { type Combo } from './combos'

/** How the deck plays against one opposing deck. */
export type Matchup = {
  id: string
  name: string
  /** The Leader of the opposing deck. */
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

export const newMatchup = (name: string, leaderId: string): Matchup => ({
  id: crypto.randomUUID(),
  name,
  leaderId,
  turn: null,
  keep: '',
  watch: '',
  plan: '',
  combos: [],
})
