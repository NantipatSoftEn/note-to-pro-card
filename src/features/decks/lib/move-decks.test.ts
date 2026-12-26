import { beforeEach, expect, it, vi } from 'vitest'
import { type Deck, useCollection } from '@/stores/collection-store'
import { newMatchup } from '../data/matchups'
import {
  fetchSharedDeck,
  fetchSharedDecks,
  saveSharedDeck,
  type SharedDeck,
} from '../shared-decks-api'
import { finishMoves, rescueMatchups } from './move-decks'

vi.mock(import('../shared-decks-api'), async (original) => ({
  ...(await original()),
  fetchSharedDecks: vi.fn(),
  fetchSharedDeck: vi.fn(),
  saveSharedDeck: vi.fn(),
}))

const own = (part: Partial<Deck>): Deck => ({
  id: 'd1',
  name: 'Navy',
  leaderId: null,
  cards: {},
  note: '',
  updatedAt: 100,
  ...part,
})
/** As the database copies a deck: the old time of the edit, version 1. */
const copy = (part: Partial<SharedDeck> = {}): SharedDeck => ({
  ...own({}),
  matchups: [],
  createdBy: 'me',
  createdByName: 'Me',
  createdAt: 500,
  version: 1,
  ...part,
})

function setUp(mine: Deck, shared: SharedDeck) {
  useCollection.setState({
    decks: [mine],
    deleted: { notes: {}, customCards: {}, decks: {}, puzzles: {} },
  })
  vi.mocked(fetchSharedDecks).mockResolvedValue([shared])
  vi.mocked(fetchSharedDeck).mockResolvedValue(shared)
}
const decks = () => useCollection.getState().decks

beforeEach(() => {
  vi.clearAllMocks()
})

it('takes the matchups along and removes the private deck', async () => {
  const kid = newMatchup('Kid', 'XX01-005')
  const shared = copy()
  setUp(own({ matchups: [kid] }), shared)
  // The sync leaves the deck here, so there is nothing to save before it.
  await rescueMatchups('me')
  expect(saveSharedDeck).not.toHaveBeenCalled()
  await finishMoves('me')
  expect(saveSharedDeck).toHaveBeenCalledWith(
    shared,
    expect.objectContaining({ matchups: [kid] })
  )
  expect(decks()).toEqual([])
  expect(useCollection.getState().deleted.decks).toHaveProperty('d1')
})

it('saves matchups before a sync when another device moved the deck', async () => {
  const kid = newMatchup('Kid', 'XX01-005')
  const law = newMatchup('Law', 'XX01-005')
  const shared = copy({ version: 3, updatedAt: 900, matchups: [law] })
  setUp(own({ matchups: [kid, law] }), shared)
  await rescueMatchups('me')
  expect(saveSharedDeck).toHaveBeenCalledWith(
    shared,
    expect.objectContaining({ matchups: [law, kid] })
  )
})

it('brings an edit made after the copy to the shared deck', async () => {
  setUp(own({ note: 'new', updatedAt: 200 }), copy())
  await finishMoves('me')
  expect(saveSharedDeck).toHaveBeenCalledWith(
    copy(),
    expect.objectContaining({ note: 'new' })
  )
  expect(decks()).toEqual([])
})

it('keeps a private copy when both were edited after the move', async () => {
  setUp(
    own({ note: 'mine', updatedAt: 950 }),
    copy({ version: 2, updatedAt: 900 })
  )
  await finishMoves('me')
  expect(saveSharedDeck).not.toHaveBeenCalled()
  expect(decks()).toMatchObject([{ name: 'Navy (สำเนา)', note: 'mine' }])
  expect(decks()[0].id).not.toBe('d1')
})

it("leaves decks alone that are private or somebody else's", async () => {
  setUp(own({}), copy({ createdBy: 'other' }))
  await finishMoves('me')
  setUp(own({ id: 'd2' }), copy())
  await finishMoves('me')
  expect(decks()).toHaveLength(1)
})

it('keeps the private deck when the save fails', async () => {
  setUp(own({ matchups: [newMatchup('Kid', '')] }), copy())
  vi.mocked(saveSharedDeck).mockRejectedValueOnce(new Error('offline'))
  await expect(finishMoves('me')).rejects.toThrow('offline')
  expect(decks()).toHaveLength(1)
})

it('does nothing on a database without the table', async () => {
  setUp(own({}), copy())
  vi.mocked(fetchSharedDecks).mockRejectedValue({ code: 'PGRST205' })
  await finishMoves('me')
  expect(decks()).toHaveLength(1)
})
