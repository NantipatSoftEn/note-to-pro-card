import {
  type CollectionData,
  type Deck,
  type Deletions,
} from '@/stores/collection-store'
import { type Card } from '@/features/cards/data/card'
import { type Combo } from '@/features/decks/data/combos'
import { type Matchup } from '@/features/decks/data/matchups'
import { type Puzzle } from '@/features/lethal/data/puzzle'

type RowBase = { id: string; updated_at: string; deleted: boolean }
type NoteRow = RowBase & { text: string; thai: string }
type DeckRow = RowBase & {
  name: string
  leader_id: string | null
  cards: Record<string, number>
  note: string
  /** Null when this device stored the deck before there were combo boards. */
  combos: Combo[] | null
  /** Null in the same way. Missing when the server has no column for them. */
  matchups?: Matchup[] | null
}
type CustomCardRow = RowBase & { data: Card | Record<string, never> }
type PuzzleRow = RowBase & { data: Puzzle | Record<string, never> }

/** The rows of one account, by table name in the `cards` schema. */
export type Rows = {
  notes: NoteRow[]
  decks: DeckRow[]
  custom_cards: CustomCardRow[]
  puzzles: PuzzleRow[]
}

export type SyncedData = CollectionData & { deleted: Deletions }

const iso = (time: number) => new Date(time).toISOString()

function toRows<T extends { updatedAt?: number }, R extends RowBase>(
  items: [string, T][],
  deletions: Record<string, number>,
  toFields: (item: T | null) => Omit<R, keyof RowBase>
): R[] {
  const present = new Set(items.map(([id]) => id))
  return [
    ...items.map(([id, item]) => ({
      ...toFields(item),
      id,
      // Cards saved before sync existed have no time, so any other copy wins.
      updated_at: iso(item.updatedAt ?? 1),
      deleted: false,
    })),
    ...Object.entries(deletions)
      .filter(([id]) => !present.has(id))
      .map(([id, time]) => ({
        ...toFields(null),
        id,
        updated_at: iso(time),
        deleted: true,
      })),
  ] as R[]
}

export function collectionToRows(data: SyncedData): Rows {
  return {
    notes: toRows(Object.entries(data.notes), data.deleted.notes, (note) => ({
      text: note?.text ?? '',
      thai: note?.thai ?? '',
    })),
    decks: toRows(
      data.decks.map((deck): [string, Deck] => [deck.id, deck]),
      data.deleted.decks,
      (deck) => ({
        name: deck?.name ?? '',
        leader_id: deck?.leaderId ?? null,
        cards: deck?.cards ?? {},
        note: deck?.note ?? '',
        combos: deck ? (deck.combos ?? null) : [],
        matchups: deck ? (deck.matchups ?? null) : [],
      })
    ),
    custom_cards: toRows(
      data.customCards.map((card): [string, Card] => [card.id, card]),
      data.deleted.customCards,
      (card) => ({ data: card ?? {} })
    ),
    puzzles: toRows(
      data.puzzles.map((puzzle): [string, Puzzle] => [puzzle.id, puzzle]),
      data.deleted.puzzles,
      (puzzle) => ({ data: puzzle ?? {} })
    ),
  }
}

const timeOf = (row: RowBase) => Date.parse(row.updated_at)

const deletionsIn = (rows: RowBase[]) =>
  Object.fromEntries(
    rows.filter((row) => row.deleted).map((row) => [row.id, timeOf(row)])
  )

export function rowsToCollection(rows: Rows): SyncedData {
  return {
    notes: Object.fromEntries(
      rows.notes
        .filter((row) => !row.deleted)
        .map((row) => [
          row.id,
          { text: row.text, thai: row.thai, updatedAt: timeOf(row) },
        ])
    ),
    decks: rows.decks
      .filter((row) => !row.deleted)
      .map((row) => ({
        id: row.id,
        name: row.name,
        leaderId: row.leader_id,
        cards: row.cards,
        note: row.note,
        combos: row.combos ?? [],
        matchups: row.matchups ?? [],
        updatedAt: timeOf(row),
      })),
    customCards: rows.custom_cards
      .filter((row) => !row.deleted)
      .map((row) => ({ ...(row.data as Card), updatedAt: timeOf(row) })),
    puzzles: rows.puzzles
      .filter((row) => !row.deleted)
      .map((row) => ({ ...(row.data as Puzzle), updatedAt: timeOf(row) })),
    deleted: {
      notes: deletionsIn(rows.notes),
      decks: deletionsIn(rows.decks),
      customCards: deletionsIn(rows.custom_cards),
      puzzles: deletionsIn(rows.puzzles),
    },
  }
}

/** Keeps the newest copy of each row, and lists the ones the server lacks. */
function mergeTable<R extends RowBase>(local: R[], remote: R[]) {
  const localIds = new Set(local.map((row) => row.id))
  const remoteById = new Map(remote.map((row) => [row.id, row]))
  const push: R[] = []
  let pulled = false
  const merged = local.map((row) => {
    const other = remoteById.get(row.id)
    if (!other || timeOf(row) > timeOf(other)) {
      push.push(row)
      return row
    }
    if (timeOf(row) === timeOf(other)) return row
    pulled = true
    return other
  })
  const added = remote.filter((row) => !localIds.has(row.id))
  return {
    merged: [...added, ...merged],
    push,
    pulled: pulled || added.length > 0,
  }
}

/** Takes the server's boards and matchups for decks from before this device knew of them. */
function fillMissing(local: DeckRow[], remote: DeckRow[]) {
  const remoteById = new Map(remote.map((row) => [row.id, row]))
  let filled = false
  const rows = local.map((row) => {
    if (row.combos && row.matchups) return row
    const other = remoteById.get(row.id)
    const combos = row.combos ?? other?.combos ?? []
    const matchups = row.matchups ?? other?.matchups ?? []
    filled ||=
      (!row.combos && combos.length > 0) ||
      (!row.matchups && matchups.length > 0)
    return { ...row, combos, matchups }
  })
  return { rows, filled }
}

/** Keeps this device's matchups when the server has no column for them. */
function keepMatchups(local: DeckRow[], remote: DeckRow[]) {
  const localById = new Map(local.map((row) => [row.id, row]))
  return remote.map((row) =>
    row.deleted || row.matchups
      ? row
      : { ...row, matchups: localById.get(row.id)?.matchups ?? [] }
  )
}

export function mergeRows(local: Rows, remote: Rows) {
  const { rows, filled } = fillMissing(local.decks, remote.decks)
  const notes = mergeTable(local.notes, remote.notes)
  const decks = mergeTable(rows, keepMatchups(rows, remote.decks))
  const cards = mergeTable(local.custom_cards, remote.custom_cards)
  const puzzles = mergeTable(local.puzzles, remote.puzzles)
  return {
    merged: {
      notes: notes.merged,
      decks: decks.merged,
      custom_cards: cards.merged,
      puzzles: puzzles.merged,
    } satisfies Rows,
    push: {
      notes: notes.push,
      decks: decks.push,
      custom_cards: cards.push,
      puzzles: puzzles.push,
    } satisfies Rows,
    /** Whether the server had anything new for this device. */
    pulled:
      notes.pulled || decks.pulled || cards.pulled || puzzles.pulled || filled,
  }
}
