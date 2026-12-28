import { readAll, supabase } from '@/lib/supabase'
import { type ImportedReplay } from './data/read-har'
import {
  type Notes,
  otherSeat,
  type Replay,
  type Seat,
  turnsOf,
} from './data/replay'

type Summary = {
  my_leader: string
  foe_leader: string
  won: boolean | null
  turns: number
}
export type ReplayRow = Summary & {
  id: string
  /** Empty when the file did not have it. */
  foe_name: string
  created_at: string
}
export type SharedReplayRow = Summary & { data: Replay; notes: Notes }
export type FullReplayRow = ReplayRow &
  SharedReplayRow & { share_token: string | null }

export const REPLAYS_KEY = ['replays']
export const replayKey = (id: string) => [...REPLAYS_KEY, id]

const SUMMARY = 'id,my_leader,foe_leader,foe_name,won,turns,created_at'

function client() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

/** The user's replays without the games in them, the last imported first. */
export const fetchReplays = () =>
  readAll<ReplayRow>((from, to) =>
    client()
      .from('replays')
      .select(SUMMARY)
      .order('created_at', { ascending: false })
      .order('id')
      .range(from, to)
  )

/** Null when there is none, or it belongs to someone else. */
export async function fetchReplay(id: string): Promise<FullReplayRow | null> {
  const { data, error } = await client()
    .from('replays')
    .select(`${SUMMARY},data,notes,share_token`)
    .eq('id', id)
    .maybeSingle()
  // An address that is not an id at all.
  if (error?.code === '22P02') return null
  if (error) throw error
  return data as FullReplayRow | null
}

export async function fetchSharedReplay(
  token: string
): Promise<SharedReplayRow | null> {
  const { data, error } = await client().rpc('shared_replay', { token })
  if (error?.code === '22P02') return null
  if (error) throw error
  return data as SharedReplayRow | null
}

/** Saves a game and gives its id. The same game again keeps its notes. */
export async function saveReplay(
  { matchId, replay, names }: ImportedReplay,
  seat: Seat
): Promise<string> {
  const foe = otherSeat(seat)
  const { data, error } = await client()
    .from('replays')
    .upsert(
      {
        match_id: matchId,
        my_leader: replay.decks[seat].leader,
        foe_leader: replay.decks[foe].leader,
        foe_name: names[foe].slice(0, 100),
        won: replay.winner === null ? null : replay.winner === seat,
        turns: turnsOf(replay),
        data: { ...replay, seat },
      },
      { onConflict: 'user_id,match_id' }
    )
    .select('id')
    .single()
  if (error) throw error
  return (data as { id: string }).id
}

async function update(
  id: string,
  change: { notes: Notes } | { share_token: string | null }
) {
  const { error } = await client()
    .from('replays')
    .update(change)
    .eq('id', id)
    .select('id')
    // An error when the row is gone.
    .single()
  if (error) throw error
}

export const saveNotes = (id: string, notes: Notes) => update(id, { notes })

/** Sharing again after a stop gives a new link. Gives the token, or null. */
export async function setShared(id: string, isShared: boolean) {
  const token = isShared ? crypto.randomUUID() : null
  await update(id, { share_token: token })
  return token
}

export async function deleteReplay(id: string) {
  const { error } = await client()
    .from('replays')
    .delete()
    .eq('id', id)
    .select('id')
    .single()
  if (error) throw error
}
