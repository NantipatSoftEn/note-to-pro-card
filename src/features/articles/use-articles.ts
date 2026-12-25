import { useQuery } from '@tanstack/react-query'
import { fetchArticles, fetchChapter } from './articles-api'

export const ARTICLES_KEY = ['articles']
export const chapterKey = (id: string | undefined) => ['article-chapter', id]

export const useArticles = () =>
  useQuery({ queryKey: ARTICLES_KEY, queryFn: fetchArticles })

export const useChapter = (id: string | undefined) =>
  useQuery({
    queryKey: chapterKey(id),
    queryFn: () => fetchChapter(id ?? ''),
    enabled: id !== undefined,
  })
