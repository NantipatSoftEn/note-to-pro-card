import { type Deck } from '@/stores/collection-store'
import { readAll, supabase } from '@/lib/supabase'

/** The parts of a deck that its editor changes. */
export type DeckContent = Omit<Deck, 'id' | 'updatedAt'>

/** A deck that all members see and edit. */
export type SharedDeck = Deck & {
  /** Null when the member's account is gone. */
  createdBy: string | null
  createdByName: string
  createdAt: number
  /** Goes up with each save. */
  version: number
}

type Row = {
  id: string
  name: string
  leader_id: string | null
  cards: Record<string, number>
  note: string
  /** The list leaves out the boards and matchups, which can be large. */
  combos?: Deck['combos']
  matchups?: Deck['matchups']
  created_by: string | null
  created_by_name: string
  created_at: string
  updated_at: string
  version: number
}

const LIST_COLUMNS =
  'id,name,leader_id,cards,note,created_by,created_by_name,created_at,updated_at,version'
const COLUMNS = `${LIST_COLUMNS},combos,matchups`

export const SHARED_DECKS_KEY = ['shared-decks']
/** Under the list's key, so that both are read again after a change. */
export const SHARED_BOARDS_KEY = [...SHARED_DECKS_KEY, 'boards']
export const sharedDeckKey = (id: string) => ['shared-deck', id]

/** The deck is not there, or no longer. */
export class DeckGoneError extends Error {}
/** Somebody saved or deleted the deck after it was read. */
export class DeckChangedError extends Error {}

function client() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

const toDeck = (row: Row): SharedDeck => ({
  id: row.id,
  name: row.name,
  leaderId: row.leader_id,
  cards: row.cards,
  note: row.note,
  combos: row.combos,
  matchups: row.matchups,
  createdBy: row.created_by,
  createdByName: row.created_by_name,
  createdAt: Date.parse(row.created_at),
  updatedAt: Date.parse(row.updated_at),
  version: row.version,
})

const toFields = (deck: DeckContent) => ({
  name: deck.name.slice(0, 200),
  leader_id: deck.leaderId,
  cards: deck.cards,
  note: deck.note,
  combos: deck.combos ?? [],
  matchups: deck.matchups ?? [],
})

/** All shared decks without their boards and matchups, the last edited first. */
export const fetchSharedDecks = () => fetchDecks(LIST_COLUMNS)

/** The same with their boards and matchups, for the list of combos. */
export const fetchSharedBoards = () => fetchDecks(COLUMNS)

async function fetchDecks(columns: string): Promise<SharedDeck[]> {
  const rows = await readAll<Row>((from, to) =>
    client()
      .from('shared_decks')
      .select(columns)
      .order('updated_at', { ascending: false })
      .order('id')
      .range(from, to)
  )
  return rows.map(toDeck)
}

export async function fetchSharedDeck(id: string): Promise<SharedDeck> {
  const { data, error } = await client()
    .from('shared_decks')
    .select(COLUMNS)
    .eq('id', id)
    .maybeSingle<Row>()
  if (error) throw error
  if (!data) throw new DeckGoneError()
  return toDeck(data)
}

export async function addSharedDeck(id: string, deck: DeckContent) {
  const { error } = await client()
    .from('shared_decks')
    .insert({ id, ...toFields(deck) })
  if (error) throw error
}

/** Saves over the version that was read, and never over a newer one. */
export async function saveSharedDeck(
  { id, version }: Pick<SharedDeck, 'id' | 'version'>,
  deck: DeckContent
): Promise<SharedDeck> {
  const { data, error } = await client()
    .from('shared_decks')
    .update(toFields(deck))
    .eq('id', id)
    .eq('version', version)
    .select(COLUMNS)
    .maybeSingle<Row>()
  if (error) throw error
  if (!data) throw new DeckChangedError()
  return toDeck(data)
}

export async function deleteSharedDeck(id: string) {
  const { data, error } = await client()
    .from('shared_decks')
    .delete()
    .eq('id', id)
    .select('id')
  if (error) throw error
  // The database skips rows that may not be deleted without an error.
  if (data.length === 0) throw new Error('Nothing was deleted')
}
