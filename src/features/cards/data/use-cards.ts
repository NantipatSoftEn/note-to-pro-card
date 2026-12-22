import { useMemo } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import { useCollection } from '@/stores/collection-store'
import { type Card, uniqueCards } from './card'
import { fetchCards, fetchSetIds, PROMOS, STARTER_DECKS } from './card-api'

export function useCards() {
  const customCards = useCollection((state) => state.customCards)
  const sets = useQuery({
    queryKey: ['card-set-ids'],
    queryFn: fetchSetIds,
    staleTime: Infinity,
  })

  const sources = [...(sets.data ?? []), STARTER_DECKS, PROMOS]
  const results = useQueries({
    queries: sources.map((source) => ({
      queryKey: ['cards', source],
      queryFn: () => fetchCards(source),
      staleTime: Infinity,
      gcTime: Infinity,
    })),
    combine: (queries) => ({
      lists: queries.map((query) => query.data),
      loading: queries.filter((query) => query.isPending).length,
      failed: queries.filter((query) => query.isError).length,
      retry: () =>
        queries
          .filter((query) => query.isError)
          .forEach((query) => void query.refetch()),
    }),
  })

  const { lists } = results
  const cards = useMemo(
    // The user's own cards come first so they win over the API's version.
    () => uniqueCards([...customCards, ...lists.flatMap((list) => list ?? [])]),
    [customCards, lists]
  )
  const byId = useMemo(
    () => new Map<string, Card>(cards.map((card) => [card.id, card])),
    [cards]
  )

  return {
    cards,
    byId,
    isLoading: sets.isPending || results.loading > 0,
    isError: sets.isError || results.failed > 0,
    retry: () => {
      if (sets.isError) void sets.refetch()
      results.retry()
    },
  }
}
