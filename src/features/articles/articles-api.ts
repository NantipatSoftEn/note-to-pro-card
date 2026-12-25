import { supabase } from '@/lib/supabase'

export type ArticleDetails = {
  title: string
  summary: string
  source_url: string
  cover_card_id: string | null
}
export type ChapterLink = { id: string; title: string; position: number }
export type Article = ArticleDetails & {
  id: string
  updated_at: string
  /** In reading order, without their text. */
  chapters: ChapterLink[]
}
export type Chapter = { id: string; title: string; body: string }

const ARTICLE =
  'id,title,summary,source_url,cover_card_id,updated_at,chapters:article_chapters(id,title,position)'

function client() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

/** The database skips rows that may not be changed without an error. */
function assertChanged(rows: unknown[]) {
  if (rows.length === 0) throw new Error('Nothing was changed')
}

const now = () => new Date().toISOString()

export async function fetchArticles(): Promise<Article[]> {
  const { data, error } = await client()
    .from('articles')
    .select(ARTICLE)
    .order('created_at', { ascending: false })
    .order('position', { referencedTable: 'article_chapters' })
  if (error) throw error
  return data
}

export async function fetchChapter(id: string): Promise<Chapter | null> {
  const { data, error } = await client()
    .from('article_chapters')
    .select('id,title,body')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function createArticle(title: string): Promise<string> {
  const { data, error } = await client()
    .from('articles')
    .insert({ title })
    .select('id')
    .single()
  if (error) throw error
  return data.id
}

/** Adds an article together with its chapters, or nothing at all. */
export async function importArticle({
  chapters,
  ...details
}: ArticleDetails & { chapters: Omit<Chapter, 'id'>[] }): Promise<string> {
  const { data, error } = await client()
    .from('articles')
    .insert(details)
    .select('id')
    .single()
  if (error) throw error
  const added = await client()
    .from('article_chapters')
    .insert(
      chapters.map((chapter, index) => ({
        ...chapter,
        article_id: data.id,
        position: index + 1,
      }))
    )
  if (added.error) {
    await deleteArticle(data.id)
    throw added.error
  }
  return data.id
}

export async function saveArticle(id: string, details: ArticleDetails) {
  const { data, error } = await client()
    .from('articles')
    .update({ ...details, updated_at: now() })
    .eq('id', id)
    .select('id')
  if (error) throw error
  assertChanged(data)
}

export async function deleteArticle(id: string) {
  const { data, error } = await client()
    .from('articles')
    .delete()
    .eq('id', id)
    .select('id')
  if (error) throw error
  assertChanged(data)
}

export async function createChapter(
  article: Article,
  title: string
): Promise<string> {
  const position = (article.chapters.at(-1)?.position ?? 0) + 1
  const { data, error } = await client()
    .from('article_chapters')
    .insert({ article_id: article.id, title, position })
    .select('id')
    .single()
  if (error) throw error
  return data.id
}

export async function saveChapter({ id, title, body }: Chapter) {
  const { data, error } = await client()
    .from('article_chapters')
    .update({ title, body, updated_at: now() })
    .eq('id', id)
    .select('id')
  if (error) throw error
  assertChanged(data)
}

export async function deleteChapter(id: string) {
  const { data, error } = await client()
    .from('article_chapters')
    .delete()
    .eq('id', id)
    .select('id')
  if (error) throw error
  assertChanged(data)
}

/** Puts each chapter in the place of the other. */
export async function swapChapters(a: ChapterLink, b: ChapterLink) {
  const move = async (id: string, position: number) => {
    const { data, error } = await client()
      .from('article_chapters')
      .update({ position })
      .eq('id', id)
      .select('id')
    if (error) throw error
    assertChanged(data)
  }
  await Promise.all([move(a.id, b.position), move(b.id, a.position)])
}
