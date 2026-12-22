import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { type Card } from '@/features/cards/data/card'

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
  updatedAt: number
}

export type CollectionData = {
  notes: Record<string, CardNote>
  customCards: Card[]
  decks: Deck[]
}

type CollectionState = CollectionData & {
  saveNote: (cardId: string, note: Pick<CardNote, 'text' | 'thai'>) => void
  saveCustomCard: (card: Card) => void
  deleteCustomCard: (cardId: string) => void
  createDeck: (deck?: Partial<Omit<Deck, 'id' | 'updatedAt'>>) => string
  updateDeck: (deckId: string, change: Partial<Omit<Deck, 'id'>>) => void
  setCopies: (deckId: string, cardId: string, copies: number) => void
  deleteDeck: (deckId: string) => void
  /** Adds imported data. An imported item replaces one with the same id. */
  merge: (data: CollectionData) => void
}

function mergeById<T extends { id: string }>(current: T[], added: T[]): T[] {
  const ids = new Set(added.map((item) => item.id))
  return [...added, ...current.filter((item) => !ids.has(item.id))]
}

export const useCollection = create<CollectionState>()(
  persist(
    (set) => ({
      notes: {},
      customCards: [],
      decks: [],

      saveNote: (cardId, { text, thai }) =>
        set((state) => {
          const { [cardId]: _, ...rest } = state.notes
          if (!text.trim() && !thai.trim()) return { notes: rest }
          return {
            notes: { ...rest, [cardId]: { text, thai, updatedAt: Date.now() } },
          }
        }),

      saveCustomCard: (card) =>
        set((state) => ({
          customCards: mergeById(state.customCards, [
            { ...card, custom: true },
          ]),
        })),

      deleteCustomCard: (cardId) =>
        set((state) => ({
          customCards: state.customCards.filter((card) => card.id !== cardId),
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
        set((state) => ({
          decks: state.decks.filter((deck) => deck.id !== deckId),
        })),

      merge: (data) =>
        set((state) => ({
          notes: { ...state.notes, ...data.notes },
          customCards: mergeById(state.customCards, data.customCards),
          decks: mergeById(state.decks, data.decks),
        })),
    }),
    { name: 'note-to-pro-card', version: 1 }
  )
)
