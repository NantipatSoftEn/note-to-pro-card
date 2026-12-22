import { useMemo } from 'react'
import { useQueries, useQuery } from '@tanstack/react-query'
import { useCollection } from '@/stores/collection-store'
import { type Card, catalogCard, uniqueCards } from './card'
import {
  fetchCards,
  fetchCatalog,
  fetchSetIds,
  PROMOS,
  STARTER_DECKS,
} from './card-api'

/** Cards from the catalog table. Effect text follows from the card API. */
export function useCards() {
  const customCards = useCollection((state) => state.customCards)
  const catalog = useQuery({
    queryKey: ['card-catalog'],
    queryFn: fetchCatalog,
    staleTime: Infinity,
    gcTime: Infinity,
  })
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
  const rows = catalog.data
  const cards = useMemo(() => {
    const apiCards = new Map(
      uniqueCards(lists.flatMap((list) => list ?? [])).map((card) => [
        card.id,
        card,
      ])
    )
    // The user's own cards come first so they win over the catalog's version.
    return uniqueCards([
      ...customCards,
      ...(rows ?? []).map((row) => catalogCard(row, apiCards.get(row.id))),
    ])
  }, [customCards, rows, lists])
  const byId = useMemo(
    () => new Map<string, Card>(cards.map((card) => [card.id, card])),
    [cards]
  )

  return {
    cards,
    byId,
    isLoading: catalog.isPending,
    isError: catalog.isError,
    effectsLoading: sets.isPending || results.loading > 0,
    effectsFailed: sets.isError || results.failed > 0,
    retry: () => {
      if (catalog.isError) void catalog.refetch()
      if (sets.isError) void sets.refetch()
      results.retry()
    },
  }
}
