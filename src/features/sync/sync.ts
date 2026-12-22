import { createClient } from '@supabase/supabase-js'
import { create } from 'zustand'
import { useCollection } from '@/stores/collection-store'
import {
  type Rows,
  collectionToRows,
  mergeRows,
  rowsToCollection,
} from './merge'

const PAGE_SIZE = 1000
const TABLES = ['notes', 'decks', 'custom_cards'] as const
const COLUMNS = {
  notes: 'id,text,thai,updated_at,deleted',
  decks: 'id,name,leader_id,cards,note,updated_at,deleted',
  custom_cards: 'id,data,updated_at,deleted',
}

function createCardsClient(url: string, key: string) {
  return createClient(url, key, { db: { schema: 'cards' } })
}
type CardsClient = ReturnType<typeof createCardsClient>

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
/** Null when the site was built without Supabase settings. */
const client = url && key ? createCardsClient(url, key) : null
export const syncAvailable = client !== null

type SyncState = {
  /** Null when signed out. */
  email: string | null
  status: 'idle' | 'syncing' | 'synced' | 'error'
}

export const useSync = create<SyncState>()(() => ({
  email: null,
  status: 'idle',
}))

async function pull(from: CardsClient): Promise<Rows> {
  const readTable = async (table: (typeof TABLES)[number]) => {
    const rows: unknown[] = []
    for (;;) {
      const { data, error } = await from
        .from(table)
        .select(COLUMNS[table])
        .order('id')
        .range(rows.length, rows.length + PAGE_SIZE - 1)
      if (error) throw error
      rows.push(...data)
      if (data.length < PAGE_SIZE) return rows
    }
  }
  const [notes, decks, custom_cards] = await Promise.all(TABLES.map(readTable))
  return { notes, decks, custom_cards } as Rows
}

async function syncOnce(target: CardsClient) {
  const remote = await pull(target)
  // Read this device's data after the wait, so that no edit made since is lost.
  const local = collectionToRows(useCollection.getState())
  const { merged, push, pulled } = mergeRows(local, remote)
  if (pulled) useCollection.getState().applySync(rowsToCollection(merged))
  for (const table of TABLES) {
    const rows: object[] = push[table]
    if (rows.length === 0) continue
    const { error } = await target.from(table).upsert(rows)
    if (error) throw error
  }
}

let running: Promise<boolean> | undefined
let again = false

/** Syncs with the server. Resolves to false when it did not work. */
export function syncNow(): Promise<boolean> {
  if (!client || !useSync.getState().email) return Promise.resolve(false)
  const target = client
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

export async function signIn(email: string, password: string) {
  if (!client) throw new Error('Sync is not configured')
  const { error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw error
}

/** Signs out on this device. Returns false when unsynced edits would be left. */
export async function signOut(): Promise<boolean> {
  if (!client || !(await syncNow())) return false
  await client.auth.signOut({ scope: 'local' })
  return true
}

/** Follows the sign-in state and syncs after edits. Returns a stop function. */
export function startSync(): () => void {
  if (!client) return () => {}
  let userId: string | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  const { data } = client.auth.onAuthStateChange((_event, session) => {
    const user = session?.user ?? null
    if (user?.id === userId) return
    userId = user?.id ?? null
    useSync.setState({ email: user?.email ?? null, status: 'idle' })
    if (!user) return
    useCollection.getState().setOwner(user.id)
    // The Supabase client must not be called from inside this callback.
    setTimeout(() => void syncNow(), 0)
  })
  const stopWatching = useCollection.subscribe((state, before) => {
    if (
      state.notes === before.notes &&
      state.decks === before.decks &&
      state.customCards === before.customCards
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
    data.subscription.unsubscribe()
    stopWatching()
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', onReturn)
    window.removeEventListener('online', onReturn)
  }
}
