import { supabase } from '@/lib/supabase'
import { type CatalogRow } from '@/features/cards/data/card'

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

export type Share = {
  token: string
  /** Whether every chapter is open, or only the first one. */
  whole: boolean
}

/** How the article is shared, or null when it is not. */
export async function fetchShare(articleId: string): Promise<Share | null> {
  const { data, error } = await client()
    .from('article_shares')
    .select('token,whole')
    .eq('article_id', articleId)
    .maybeSingle()
  if (error) throw error
  return data
}

/** Makes a new link. The database chooses its token. */
export async function startShare(articleId: string, whole: boolean) {
  const { error } = await client()
    .from('article_shares')
    .insert({ article_id: articleId, whole })
  if (error) throw error
}

export async function changeShare(articleId: string, whole: boolean) {
  const { data, error } = await client()
    .from('article_shares')
    .update({ whole })
    .eq('article_id', articleId)
    .select('article_id')
  if (error) throw error
  assertChanged(data)
}

/** Ends the link for good. */
export async function stopShare(articleId: string) {
  const { data, error } = await client()
    .from('article_shares')
    .delete()
    .eq('article_id', articleId)
    .select('article_id')
  if (error) throw error
  assertChanged(data)
}

export type SharedArticle = Pick<
  Article,
  'id' | 'title' | 'summary' | 'source_url'
> & { chapters: (ChapterLink & { open: boolean })[] }
export type SharedChapter = Chapter & {
  /** The cards that the text shows. Visitors can't read the catalog. */
  cards: CatalogRow[]
}

/** What a link opens, without an account. Null when it does not work. */
export async function fetchSharedArticle(
  token: string
): Promise<SharedArticle | null> {
  const { data, error } = await client().rpc('shared_article', {
    share_token: token,
  })
  if (error) throw error
  return data
}

export async function fetchSharedChapter(
  token: string,
  chapterId: string
): Promise<SharedChapter | null> {
  const { data, error } = await client().rpc('shared_chapter', {
    share_token: token,
    chapter_id: chapterId,
  })
  if (error) throw error
  return data
}
