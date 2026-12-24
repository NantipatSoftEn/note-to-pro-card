import { beforeEach, describe, expect, it } from 'vitest'
import { useCollection } from '@/stores/collection-store'
import { type Combo, newCombo } from '@/features/decks/data/combos'
import { type Matchup, newMatchup } from '@/features/decks/data/matchups'
import { newPuzzle } from '@/features/lethal/data/puzzle'
import {
  type SyncedData,
  collectionToRows,
  mergeRows,
  rowsToCollection,
} from './merge'

const empty: SyncedData = {
  notes: {},
  decks: [],
  customCards: [],
  puzzles: [],
  deleted: { notes: {}, decks: {}, customCards: {}, puzzles: {} },
}
const note = (text: string, updatedAt: number) => ({
  text,
  thai: '',
  updatedAt,
})
const deck = (name: string, updatedAt: number) => ({
  id: 'd1',
  name,
  leaderId: 'OP01-001',
  cards: { 'OP01-016': 4 },
  note: '',
  combos: [] as Combo[],
  matchups: [] as Matchup[],
  updatedAt,
})

function sync(local: SyncedData, remote: SyncedData) {
  const result = mergeRows(collectionToRows(local), collectionToRows(remote))
  return { ...result, data: rowsToCollection(result.merged) }
}

describe('sync merge', () => {
  it('keeps a collection unchanged through rows and back', () => {
    const data = {
      ...empty,
      notes: { 'OP01-016': note('a', 5) },
      decks: [deck('Red', 7)],
      puzzles: [{ ...newPuzzle('Lethal'), updatedAt: 8 }],
      deleted: { ...empty.deleted, notes: { 'OP01-002': 6 } },
    }
    expect(rowsToCollection(collectionToRows(data))).toEqual(data)
  })

  it('never loses boards to a deck stored before there were any', () => {
    const { combos: _, ...old } = deck('Red', 7)
    const combos = [newCombo('Rush')]
    const server = { ...empty, decks: [{ ...deck('Red', 7), combos }] }
    const same = sync({ ...empty, decks: [old] }, server)
    expect(same.pulled).toBe(true)
    expect(same.data.decks[0].combos).toEqual(combos)
    const edited = sync({ ...empty, decks: [{ ...old, updatedAt: 9 }] }, server)
    expect(edited.push.decks[0].combos).toEqual(combos)
  })

  it('never loses matchups to a deck stored before there were any', () => {
    const { matchups: _, ...old } = deck('Red', 7)
    const matchups = [newMatchup('Kaido', 'OP01-061')]
    const server = { ...empty, decks: [{ ...deck('Red', 7), matchups }] }
    const same = sync({ ...empty, decks: [old] }, server)
    expect(same.pulled).toBe(true)
    expect(same.data.decks[0].matchups).toEqual(matchups)
    const edited = sync({ ...empty, decks: [{ ...old, updatedAt: 9 }] }, server)
    expect(edited.push.decks[0].matchups).toEqual(matchups)
  })

  it('keeps matchups when a newer deck comes from a server without them', () => {
    const matchups = [newMatchup('Kaido', 'OP01-061')]
    const remote = collectionToRows({ ...empty, decks: [deck('New', 9)] })
    delete remote.decks[0].matchups
    const { merged } = mergeRows(
      collectionToRows({ ...empty, decks: [{ ...deck('Red', 7), matchups }] }),
      remote
    )
    expect(rowsToCollection(merged).decks[0]).toMatchObject({
      name: 'New',
      matchups,
    })
  })

  it('combines items that exist on one side only', () => {
    const { data, push } = sync(
      { ...empty, notes: { A: note('local', 1) } },
      { ...empty, notes: { B: note('remote', 1) } }
    )
    expect(Object.keys(data.notes).sort()).toEqual(['A', 'B'])
    expect(push.notes.map((row) => row.id)).toEqual(['A'])
  })

  it('keeps the newest edit whichever side it is on', () => {
    const older = { ...empty, decks: [deck('old', 1)] }
    const newer = { ...empty, decks: [deck('new', 2)] }
    expect(sync(older, newer).data.decks[0].name).toBe('new')
    expect(sync(older, newer).push.decks).toHaveLength(0)
    expect(sync(newer, older).data.decks[0].name).toBe('new')
    expect(sync(newer, older).push.decks).toHaveLength(1)
  })

  it('passes on a deletion, but not over a later edit', () => {
    const gone = { ...empty, deleted: { ...empty.deleted, notes: { A: 5 } } }
    expect(
      sync({ ...empty, notes: { A: note('x', 1) } }, gone).data.notes
    ).toEqual({})
    expect(
      sync({ ...empty, notes: { A: note('x', 9) } }, gone).data.notes
    ).toHaveProperty('A')
  })

  it('has nothing left to do after a sync', () => {
    const { data } = sync(
      { ...empty, notes: { A: note('a', 1) } },
      { ...empty, decks: [deck('Red', 2)] }
    )
    const second = sync(data, data)
    expect(second.pulled).toBe(false)
    expect(Object.values(second.push).flat()).toEqual([])
  })
})

describe('collection store', () => {
  beforeEach(() => {
    useCollection.setState({ ...empty, owner: null })
  })
  const store = () => useCollection.getState()

  it('remembers deletions', () => {
    const id = store().createDeck()
    store().deleteDeck(id)
    const puzzle = newPuzzle('Lethal')
    store().savePuzzle(puzzle)
    store().savePuzzle({ ...puzzle, name: 'Renamed' })
    expect(store().puzzles.map(({ name }) => name)).toEqual(['Renamed'])
    store().deletePuzzle(puzzle.id)
    store().saveNote('A', { text: 'x', thai: '' })
    store().saveNote('A', { text: '', thai: '' })
    expect(store().deleted.decks[id]).toBeGreaterThan(0)
    expect(store().deleted.notes['A']).toBeGreaterThan(0)
    expect(store().deleted.puzzles[puzzle.id]).toBeGreaterThan(0)
  })

  it('brings a deleted note back from a backup', () => {
    useCollection.setState({
      deleted: { ...empty.deleted, notes: { A: 100 } },
    })
    store().merge({ ...empty, notes: { A: note('x', 1) } })
    const { data } = sync(store(), {
      ...empty,
      deleted: { ...empty.deleted, notes: { A: 100 } },
    })
    expect(data.notes['A'].text).toBe('x')
  })

  it("does not mix two accounts' data", () => {
    store().saveNote('A', { text: 'x', thai: '' })
    store().setOwner('one')
    expect(store().notes).toHaveProperty('A')
    store().setOwner('two')
    expect(store().notes).toEqual({})
  })
})
