const VIDEO_ID = /^[\w-]{11}$/
const HOSTS = ['youtube.com', 'm.youtube.com', 'music.youtube.com']

/** The id in a link to a clip, a Short or a live, or null for anything else. */
export function toVideoId(text: string): string | null {
  const link = text.trim()
  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(link) ? link : `https://${link}`)
  } catch {
    return null
  }
  const host = url.hostname.replace(/^www\./, '')
  const [first, second] = url.pathname.split('/').filter(Boolean)
  let id: string | null | undefined
  if (host === 'youtu.be') id = first
  else if (HOSTS.includes(host)) {
    if (first === 'watch') id = url.searchParams.get('v')
    else if (['shorts', 'live', 'embed'].includes(first)) id = second
  }
  return id && VIDEO_ID.test(id) ? id : null
}

export const watchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`

/** 320 by 180 pixels. YouTube has this size for every clip. */
export const thumbnailUrl = (id: string) =>
  `https://i.ytimg.com/vi/${id}/mqdefault.jpg`

/** Asks YouTube for the name and channel of a clip. This needs no key. */
export async function fetchVideoInfo(
  id: string
): Promise<{ title: string; channel: string }> {
  const query = new URLSearchParams({ format: 'json', url: watchUrl(id) })
  const response = await fetch(`https://www.youtube.com/oembed?${query}`)
  if (!response.ok) throw new Error(`YouTube answered ${response.status}`)
  const info = await response.json()
  return { title: info.title ?? '', channel: info.author_name ?? '' }
}
