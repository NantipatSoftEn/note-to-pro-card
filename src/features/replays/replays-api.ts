import { readAll, supabase } from '@/lib/supabase'
import { type Owner } from '@/features/lethal/data/puzzle'
import { type ImportedReplay } from './data/read-har'
import {
  type Notes,
  otherSeat,
  type Seat,
  type StoredReplay,
  turnsOf,
} from './data/replay'

export type Names = Record<Owner, string>

type Summary = {
  /** The game's number on oplaytcg.com. */
  match_id: string
  my_leader: string
  foe_leader: string
  /** Names are empty when unknown. */
  my_name: string
  foe_name: string
  won: boolean | null
  turns: number
}
export type ReplayRow = Summary & {
  id: string
  created_at: string
}
export type SharedReplayRow = Summary & { data: StoredReplay; notes: Notes }
export type FullReplayRow = ReplayRow &
  SharedReplayRow & { share_token: string | null }

/** Who played whom, for a game with at least one known name. */
export const versus = (row: Pick<Summary, 'my_name' | 'foe_name'>) =>
  `${row.my_name || 'เรา'} เจอ ${row.foe_name || 'คู่แข่ง'}`

export const REPLAYS_KEY = ['replays']
export const replayKey = (id: string) => [...REPLAYS_KEY, id]

const SUMMARY =
  'id,match_id,my_leader,foe_leader,my_name,foe_name,won,turns,created_at'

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

const cleanName = (name: string) => name.trim().slice(0, 100)

/**
 * Saves a game and gives its id. The same game again keeps its notes, the
 * AI's game, and the names that are not given now.
 */
export async function saveReplay(
  { matchId, replay, names }: ImportedReplay,
  seat: Seat
): Promise<string> {
  const foe = otherSeat(seat)
  const myName = cleanName(names[seat])
  const foeName = cleanName(names[foe])
  const known = await client()
    .from('replays')
    .select('ai:data->ai')
    .eq('match_id', matchId)
    .maybeSingle()
  if (known.error) throw known.error
  const ai = (known.data as { ai: StoredReplay['ai'] | null } | null)?.ai
  const { data, error } = await client()
    .from('replays')
    .upsert(
      {
        match_id: matchId,
        my_leader: replay.decks[seat].leader,
        foe_leader: replay.decks[foe].leader,
        ...(myName && { my_name: myName }),
        ...(foeName && { foe_name: foeName }),
        won: replay.winner === null ? null : replay.winner === seat,
        turns: turnsOf(replay),
        data: { ...replay, seat, ...(ai && { ai }) },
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
  change:
    | { notes: Notes }
    | { share_token: string | null }
    | { my_name: string; foe_name: string }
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

export const saveNames = (id: string, { me, foe }: Names) =>
  update(id, { my_name: cleanName(me), foe_name: cleanName(foe) })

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
