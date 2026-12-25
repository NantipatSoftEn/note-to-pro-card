export const MAX_TAGS = 10

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

/**
 * Adds what the user typed to the tags. A tag that is already in use keeps the
 * spelling it has, so that the same tag is not made twice.
 */
export function addTags(tags: string[], text: string, used: string[]) {
  const next = [...tags]
  for (const part of text.split(',')) {
    const typed = part
      .trim()
      .replace(/^#+\s*/, '')
      .replace(/\s+/g, ' ')
    if (!typed || next.some((tag) => same(tag, typed))) continue
    next.push(used.find((tag) => same(tag, typed)) ?? typed)
  }
  return next.slice(0, MAX_TAGS)
}

/** Every tag in use, the most used first. */
export function countTags(videos: { tags: string[] }[]): string[] {
  const counts = new Map<string, number>()
  for (const tag of videos.flatMap((video) => video.tags))
    counts.set(tag, (counts.get(tag) ?? 0) + 1)
  return [...counts]
    .sort(([a, x], [b, y]) => y - x || a.localeCompare(b, 'th'))
    .map(([tag]) => tag)
}
