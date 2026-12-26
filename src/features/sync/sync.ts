import { create } from 'zustand'
import { useCollection } from '@/stores/collection-store'
import { type CardsClient, readAll, supabase } from '@/lib/supabase'
import { endSession, useSession } from '@/features/account/session'
import { finishMoves, rescueMatchups } from '@/features/decks/lib/move-decks'
import {
  type Rows,
  collectionToRows,
  mergeRows,
  rowsToCollection,
} from './merge'

const TABLES = ['notes', 'decks', 'custom_cards', 'puzzles'] as const
const COLUMNS = {
  notes: 'id,text,thai,updated_at,deleted',
  decks: 'id,name,leader_id,cards,note,combos,updated_at,deleted',
  custom_cards: 'id,data,updated_at,deleted',
  puzzles: 'id,data,updated_at,deleted',
}

type SyncState = {
  status: 'idle' | 'syncing' | 'synced' | 'error'
}

export const useSync = create<SyncState>()(() => ({ status: 'idle' }))

async function pull(from: CardsClient): Promise<Rows> {
  const readTable = (table: (typeof TABLES)[number]) =>
    readAll((first, last) =>
      from.from(table).select(COLUMNS[table]).order('id').range(first, last)
    )
  const [notes, decks, custom_cards, puzzles] = await Promise.all(
    TABLES.map(readTable)
  )
  return { notes, decks, custom_cards, puzzles } as Rows
}

/** The table has no column for matchups yet, so they stay on this device. */
function toServer({ matchups: _, ...row }: Rows['decks'][number]) {
  return row
}

/** The account whose moves to the shared list are finished on this device. */
let movedFor: string | null = null

async function syncOnce(target: CardsClient) {
  const { userId } = useSession.getState()
  const moving = userId && movedFor !== userId ? userId : null
  // The sync can remove decks that another device has moved.
  if (moving) await rescueMatchups(moving)
  const remote = await pull(target)
  // Read this device's data after the wait, so that no edit made since is lost.
  const local = collectionToRows(useCollection.getState())
  const { merged, push, pulled } = mergeRows(local, remote)
  if (pulled) useCollection.getState().applySync(rowsToCollection(merged))
  for (const table of TABLES) {
    const rows: object[] =
      table === 'decks' ? push.decks.map(toServer) : push[table]
    if (rows.length === 0) continue
    const { error } = await target.from(table).upsert(rows)
    if (error) throw error
  }
  if (moving) {
    await finishMoves(moving)
    movedFor = moving
  }
}

let running: Promise<boolean> | undefined
let again = false

/** Syncs with the server. Resolves to false when it did not work. */
export function syncNow(): Promise<boolean> {
  if (!supabase || useSession.getState().status !== 'member')
    return Promise.resolve(false)
  const target = supabase
  again = true
  running ??= (async () => {
    useSync.setState({ status: 'syncing' })
    try {
      while (again) {
        again = false
        await syncOnce(target)
      }
      useSync.setState({ status: 'synced' })
      return true
    } catch {
      useSync.setState({ status: 'error' })
      return false
    } finally {
      running = undefined
    }
  })()
  return running
}

/** Signs out on this device. Returns false when unsynced edits would be left. */
export async function signOut(): Promise<boolean> {
  if (!(await syncNow())) return false
  await endSession()
  return true
}

/** Syncs a member's data now and after edits. Returns a stop function. */
export function startSync(userId: string): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  useSync.setState({ status: 'idle' })
  useCollection.getState().setOwner(userId)
  void syncNow()

  const stopWatching = useCollection.subscribe((state, before) => {
    if (
      state.notes === before.notes &&
      state.decks === before.decks &&
      state.customCards === before.customCards &&
      state.puzzles === before.puzzles
    )
      return
    clearTimeout(timer)
    timer = setTimeout(() => void syncNow(), 1500)
  })
  const onReturn = () => {
    if (document.visibilityState === 'visible') void syncNow()
  }
  document.addEventListener('visibilitychange', onReturn)
  window.addEventListener('online', onReturn)

  return () => {
    stopWatching()
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', onReturn)
    window.removeEventListener('online', onReturn)
  }
}
