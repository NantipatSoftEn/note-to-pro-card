import { type Deck, useCollection } from '@/stores/collection-store'
import { type Matchup } from '../data/matchups'
import {
  addSharedDeck,
  DeckGoneError,
  fetchSharedDeck,
  fetchSharedDecks,
  saveSharedDeck,
  type SharedDeck,
} from '../shared-decks-api'

/** Moves a private deck to the list that all members see and edit. */
export async function shareWithEveryone(deck: Deck) {
  await addSharedDeck(deck.id, deck)
  useCollection.getState().deleteDeck(deck.id)
}

/*
 * The database copied the decks that existed to the shared list, without the
 * matchups, which are stored on the devices only. The rest of this file finishes
 * that move on each device: it adds the matchups and removes the private deck. It
 * also finishes a move that stopped halfway because the connection was lost.
 */

const ownDeck = (id: string) =>
  useCollection.getState().decks.find((deck) => deck.id === id)

/** Whether the database made this copy and nobody has saved it since. */
const isUntouched = ({ version, updatedAt, createdAt }: SharedDeck) =>
  version === 1 && updatedAt < createdAt

function addMatchups(shared: Matchup[] = [], own: Matchup[] = []) {
  const ids = new Set(shared.map(({ id }) => id))
  return [...shared, ...own.filter(({ id }) => !ids.has(id))]
}

/** Adds the matchups that only this device has. */
async function saveMatchups(own: Deck, shared: SharedDeck) {
  const matchups = addMatchups(shared.matchups, own.matchups)
  if (matchups.length > (shared.matchups?.length ?? 0))
    await saveSharedDeck(shared, { ...shared, matchups })
}

/** Calls back for each private deck that this user also has in the shared list. */
async function forEachMoved(
  userId: string,
  act: (own: Deck, shared: SharedDeck) => Promise<void>
) {
  if (useCollection.getState().decks.length === 0) return
  let list: SharedDeck[]
  try {
    list = await fetchSharedDecks()
  } catch (error) {
    // The site is newer than the database, which has no such table yet.
    if ((error as { code?: string }).code === 'PGRST205') return
    throw error
  }
  for (const { id, createdBy } of list) {
    if (createdBy !== userId || !ownDeck(id)) continue
    try {
      const shared = await fetchSharedDeck(id)
      // Read after the wait, so that no edit made since is lost.
      const own = ownDeck(id)
      if (own) await act(own, shared)
    } catch (error) {
      // Deleted by somebody just now, so the private deck stays.
      if (!(error instanceof DeckGoneError)) throw error
    }
  }
}

/** Run before a sync, which takes away decks that another device has moved. */
export const rescueMatchups = (userId: string) =>
  forEachMoved(userId, async (own, shared) => {
    // No device has moved an untouched one, so the sync leaves it here.
    if (!isUntouched(shared)) await saveMatchups(own, shared)
  })

/** Run after a sync, when the private decks here are the newest ones. */
export const finishMoves = (userId: string) =>
  forEachMoved(userId, async (own, shared) => {
    const isNewer = own.updatedAt > shared.updatedAt
    if (!isNewer) await saveMatchups(own, shared)
    else if (shared.version === 1)
      await saveSharedDeck(shared, {
        ...own,
        matchups: addMatchups(shared.matchups, own.matchups),
      })
    // Changed during the save. The next visit moves it.
    if (ownDeck(own.id) !== own) return
    const { createDeck, deleteDeck } = useCollection.getState()
    if (isNewer && shared.version > 1) {
      // Both were edited after the move, so neither replaces the other.
      const { id: _, updatedAt: __, ...content } = own
      createDeck({ ...content, name: `${own.name} (สำเนา)` })
    }
    deleteDeck(own.id)
  })
