import { type Deck } from '@/stores/collection-store'
import { type Combo } from '@/features/decks/data/combos'

/** One side of a board: a deck, or an opponent that has no deck. */
export type Side = {
  name: string
  leaderId: string | null
  /** Missing when the opponent has no deck, or it was deleted. */
  deck?: Deck
}

/** A combo with the deck it belongs to, and the deck it is played against. */
export type Board = {
  combo: Combo
  deck: Deck
  /** Whether only the user sees it. */
  isPrivate: boolean
  own: Side
  foe?: Side
}

const sideOf = (deck: Deck): Side => ({
  name: deck.name,
  leaderId: deck.leaderId,
  deck,
})

/** Every combo of the decks, those of the last edited decks first. */
export function listBoards(own: Deck[], shared: Deck[]): Board[] {
  const ids = new Set(own.map(({ id }) => id))
  const decks = [...own, ...shared.filter(({ id }) => !ids.has(id))]
  const byId = new Map(decks.map((deck) => [deck.id, deck]))
  return [...decks]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .flatMap((deck) => {
      const common = {
        deck,
        isPrivate: ids.has(deck.id),
        own: sideOf(deck),
      }
      return [
        ...(deck.combos ?? []).map((combo): Board => ({ ...common, combo })),
        ...(deck.matchups ?? []).flatMap((matchup) => {
          const linked = byId.get(matchup.deckId ?? '')
          const foe = linked
            ? sideOf(linked)
            : { name: matchup.name, leaderId: matchup.leaderId || null }
          return matchup.combos.map(
            (combo): Board => ({ ...common, combo, foe })
          )
        }),
      ]
    })
}

/** Whether a board's name or one of its decks has the searched text. */
export const matchesSearch = ({ combo, own, foe }: Board, search: string) =>
  `${combo.name}\n${own.name}\n${foe?.name ?? ''}`
    .toLowerCase()
    .includes(search.trim().toLowerCase())
