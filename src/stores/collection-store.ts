import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { type Card } from '@/features/cards/data/card'
import { type Combo } from '@/features/decks/data/combos'
import { type Matchup } from '@/features/decks/data/matchups'
import { type Puzzle } from '@/features/lethal/data/puzzle'

export type CardNote = {
  text: string
  /** The user's own Thai translation, shown instead of the automatic one. */
  thai: string
  updatedAt: number
}

export type Deck = {
  id: string
  name: string
  leaderId: string | null
  /** Card number to number of copies. */
  cards: Record<string, number>
  note: string
  /** Missing in decks that were stored before there were combo boards. */
  combos?: Combo[]
  /** Missing in decks that were stored before there were matchups. */
  matchups?: Matchup[]
  updatedAt: number
}

export type CollectionData = {
  notes: Record<string, CardNote>
  customCards: Card[]
  decks: Deck[]
  puzzles: Puzzle[]
}

/** When each deleted item was deleted, so that a sync can pass it on. */
export type Deletions = Record<
  'notes' | 'customCards' | 'decks' | 'puzzles',
  Times
>
type Times = Record<string, number>

type CollectionState = CollectionData & {
  deleted: Deletions
  /** The account this data was last synced with. */
  owner: string | null
  saveNote: (cardId: string, note: Pick<CardNote, 'text' | 'thai'>) => void
  saveCustomCard: (card: Card) => void
  deleteCustomCard: (cardId: string) => void
  createDeck: (deck?: Partial<Omit<Deck, 'id' | 'updatedAt'>>) => string
  updateDeck: (deckId: string, change: Partial<Omit<Deck, 'id'>>) => void
  setCopies: (deckId: string, cardId: string, copies: number) => void
  deleteDeck: (deckId: string) => void
  /** Adds the puzzle, or replaces the one with the same id. */
  savePuzzle: (puzzle: Puzzle) => void
  deletePuzzle: (puzzleId: string) => void
  /** Adds imported data. An imported item replaces one with the same id. */
  merge: (data: CollectionData) => void
  /** Replaces everything with the result of a sync. */
  applySync: (data: CollectionData & { deleted: Deletions }) => void
  /** Clears the data first when it belongs to another account. */
  setOwner: (userId: string) => void
}

/** Keeps the last Leader in the matchups against a deck that is deleted. */
function keepLeader(deck: Deck, gone: Deck | undefined): Deck {
  if (!gone?.leaderId || !deck.matchups?.some((m) => m.deckId === gone.id))
    return deck
  const { id, leaderId } = gone
  return {
    ...deck,
    matchups: deck.matchups.map((matchup) =>
      matchup.deckId === id ? { ...matchup, leaderId } : matchup
    ),
  }
}

const emptyCollection = {
  notes: {},
  customCards: [],
  decks: [],
  puzzles: [],
  deleted: { notes: {}, customCards: {}, decks: {}, puzzles: {} },
}

function without<T>(record: Record<string, T>, id: string) {
  const { [id]: _, ...rest } = record
  return rest
}

/** Makes an imported item win over a newer edit or deletion of the same item. */
function asNewest<T extends { updatedAt?: number }>(item: T, known = 0): T {
  return (item.updatedAt ?? 0) > known || !known
    ? item
    : { ...item, updatedAt: Date.now() }
}

function mergeById<T extends { id: string }>(current: T[], added: T[]): T[] {
  const ids = new Set(added.map((item) => item.id))
  return [...added, ...current.filter((item) => !ids.has(item.id))]
}

function markDeleted(
  { deleted }: { deleted: Deletions },
  kind: keyof Deletions,
  id: string
): Deletions {
  return { ...deleted, [kind]: { ...deleted[kind], [id]: Date.now() } }
}

export const useCollection = create<CollectionState>()(
  persist(
    (set) => ({
      ...emptyCollection,
      owner: null,

      saveNote: (cardId, { text, thai }) =>
        set((state) => {
          const rest = without(state.notes, cardId)
          if (!text.trim() && !thai.trim()) {
            if (!state.notes[cardId]) return state
            return { notes: rest, deleted: markDeleted(state, 'notes', cardId) }
          }
          return {
            notes: { ...rest, [cardId]: { text, thai, updatedAt: Date.now() } },
          }
        }),

      saveCustomCard: (card) =>
        set((state) => ({
          customCards: mergeById(state.customCards, [
            { ...card, custom: true, updatedAt: Date.now() },
          ]),
        })),

      deleteCustomCard: (cardId) =>
        set((state) => ({
          customCards: state.customCards.filter((card) => card.id !== cardId),
          deleted: markDeleted(state, 'customCards', cardId),
        })),

      createDeck: (deck) => {
        const id = crypto.randomUUID()
        set((state) => ({
          decks: [
            {
              name: 'เด็คใหม่',
              leaderId: null,
              cards: {},
              note: '',
              ...deck,
              id,
              updatedAt: Date.now(),
            },
            ...state.decks,
          ],
        }))
        return id
      },

      updateDeck: (deckId, change) =>
        set((state) => ({
          decks: state.decks.map((deck) =>
            deck.id === deckId
              ? { ...deck, ...change, updatedAt: Date.now() }
              : deck
          ),
        })),

      setCopies: (deckId, cardId, copies) =>
        set((state) => ({
          decks: state.decks.map((deck) => {
            if (deck.id !== deckId) return deck
            const cards = { ...deck.cards, [cardId]: copies }
            if (copies <= 0) delete cards[cardId]
            return { ...deck, cards, updatedAt: Date.now() }
          }),
        })),

      deleteDeck: (deckId) =>
        set((state) => {
          const gone = state.decks.find((deck) => deck.id === deckId)
          return {
            decks: state.decks
              .filter((deck) => deck.id !== deckId)
              .map((deck) => keepLeader(deck, gone)),
            deleted: markDeleted(state, 'decks', deckId),
          }
        }),

      savePuzzle: (puzzle) =>
        set((state) => {
          const saved = { ...puzzle, updatedAt: Date.now() }
          return {
            puzzles: state.puzzles.some(({ id }) => id === puzzle.id)
              ? state.puzzles.map((item) =>
                  item.id === puzzle.id ? saved : item
                )
              : [saved, ...state.puzzles],
          }
        }),

      deletePuzzle: (puzzleId) =>
        set((state) => ({
          puzzles: state.puzzles.filter(({ id }) => id !== puzzleId),
          deleted: markDeleted(state, 'puzzles', puzzleId),
        })),

      merge: (data) =>
        set((state) => {
          const { deleted } = state
          const times = (items: { id: string; updatedAt?: number }[]) =>
            new Map(items.map((item) => [item.id, item.updatedAt]))
          const cardTimes = times(state.customCards)
          const deckTimes = times(state.decks)
          const puzzleTimes = times(state.puzzles)
          const notes = Object.entries(data.notes).map(([id, note]) => [
            id,
            asNewest(note, state.notes[id]?.updatedAt ?? deleted.notes[id]),
          ])
          return {
            notes: { ...state.notes, ...Object.fromEntries(notes) },
            customCards: mergeById(
              state.customCards,
              data.customCards.map((card) =>
                asNewest(
                  card,
                  cardTimes.get(card.id) ?? deleted.customCards[card.id]
                )
              )
            ),
            decks: mergeById(
              state.decks,
              data.decks.map((deck) =>
                asNewest(deck, deckTimes.get(deck.id) ?? deleted.decks[deck.id])
              )
            ),
            puzzles: mergeById(
              state.puzzles,
              data.puzzles.map((puzzle) =>
                asNewest(
                  puzzle,
                  puzzleTimes.get(puzzle.id) ?? deleted.puzzles[puzzle.id]
                )
              )
            ),
          }
        }),

      applySync: (data) => set(data),

      setOwner: (userId) =>
        set((state) =>
          state.owner && state.owner !== userId
            ? { ...emptyCollection, owner: userId }
            : { owner: userId }
        ),
    }),
    {
      name: 'note-to-pro-card',
      version: 2,
      migrate: (stored) => {
        // Version 1 had no puzzles.
        const state = stored as CollectionState
        return {
          ...state,
          puzzles: state.puzzles ?? [],
          deleted: { ...emptyCollection.deleted, ...state.deleted },
        }
      },
    }
  )
)
