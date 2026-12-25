import { type ArticleDetails, type Chapter } from './articles-api'

export type ImportedArticle = ArticleDetails & {
  chapters: Omit<Chapter, 'id'>[]
}

/**
 * Reads an article from a Markdown file. Each `# heading` starts a chapter, and
 * the file may open with `title`, `summary`, `source` and `cover` lines between
 * two `---` lines.
 */
export function parseArticleFile(
  text: string,
  fileName: string
): ImportedArticle {
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const front = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source)
  const fields = new Map(
    front?.[1].split('\n').map((line) => {
      const colon = line.indexOf(':')
      return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()]
    })
  )
  const name = fileName.replace(/\.[^.]*$/, '')
  const title = fields.get('title') || name

  // The first part is whatever stands before the first heading.
  const [intro, ...parts] = source
    .slice(front?.[0].length ?? 0)
    .split(/^# +(?=\S)/m)
  const chapters = parts.map((part) => {
    const [heading, ...body] = part.split('\n')
    return { title: heading.trim(), body: body.join('\n').trim() }
  })
  if (intro.trim()) chapters.unshift({ title, body: intro.trim() })
  return {
    title,
    summary: fields.get('summary') ?? '',
    source_url: fields.get('source') ?? '',
    cover_card_id: fields.get('cover') || null,
    chapters,
  }
}
