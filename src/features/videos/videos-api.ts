import { readAll, supabase } from '@/lib/supabase'

export type VideoDetails = { title: string; note: string; tags: string[] }
export type NewVideo = VideoDetails & { video_id: string; channel: string }
export type Video = NewVideo & {
  /** Null when the member's account is gone. */
  added_by: string | null
}

export const VIDEOS_KEY = ['videos']

export class DuplicateVideoError extends Error {}

function client() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

/** The database skips rows that may not be changed without an error. */
function assertChanged(rows: unknown[]) {
  if (rows.length === 0) throw new Error('Nothing was changed')
}

/** All clips, the last added first. */
export const fetchVideos = () =>
  readAll<Video>((from, to) =>
    client()
      .from('videos')
      .select('video_id,title,channel,note,tags,added_by')
      .order('created_at', { ascending: false })
      .order('video_id')
      .range(from, to)
  )

export async function addVideo(video: NewVideo) {
  const { error } = await client().from('videos').insert(video)
  if (error?.code === '23505') throw new DuplicateVideoError()
  if (error) throw error
}

export async function saveVideo(id: string, details: VideoDetails) {
  const { data, error } = await client()
    .from('videos')
    .update(details)
    .eq('video_id', id)
    .select('video_id')
  if (error) throw error
  assertChanged(data)
}

export async function deleteVideo(id: string) {
  const { data, error } = await client()
    .from('videos')
    .delete()
    .eq('video_id', id)
    .select('video_id')
  if (error) throw error
  assertChanged(data)
}
