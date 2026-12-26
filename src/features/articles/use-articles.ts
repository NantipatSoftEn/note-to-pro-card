import { useQuery } from '@tanstack/react-query'
import {
  type ChapterLink,
  fetchArticles,
  fetchChapter,
  fetchShare,
} from './articles-api'

export const ARTICLES_KEY = ['articles']
export const chapterKey = (id: string | undefined) => ['article-chapter', id]
export const shareKey = (articleId: string) => ['article-share', articleId]

export const useArticles = () =>
  useQuery({ queryKey: ARTICLES_KEY, queryFn: fetchArticles })

export const useChapter = (id: string | undefined) =>
  useQuery({
    queryKey: chapterKey(id),
    queryFn: () => fetchChapter(id ?? ''),
    enabled: id !== undefined,
  })

export const useShare = (articleId: string, enabled: boolean) =>
  useQuery({
    queryKey: shareKey(articleId),
    queryFn: () => fetchShare(articleId),
    enabled,
  })

/** The chapter of the address. One that was deleted gives the first one. */
export function currentChapter<T extends ChapterLink>(
  chapters: T[],
  id: string | undefined
): T | undefined {
  return chapters.find((chapter) => chapter.id === id) ?? chapters.at(0)
}
