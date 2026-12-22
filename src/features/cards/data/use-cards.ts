import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useCollection } from '@/stores/collection-store'
import { type Card, catalogCard, uniqueCards } from './card'
import { fetchCatalog, fetchEffects } from './card-api'

/** Cards from the catalog table, with the effect text that ships with the site. */
export function useCards() {
  const customCards = useCollection((state) => state.customCards)
  const catalog = useQuery({
    queryKey: ['card-catalog'],
    queryFn: fetchCatalog,
    staleTime: Infinity,
    gcTime: Infinity,
  })
  const effects = useQuery({
    queryKey: ['card-effects'],
    queryFn: fetchEffects,
    staleTime: Infinity,
    gcTime: Infinity,
  })

  // Cards wait for the effects, so an opened card never lacks its text only
  // because it was opened early.
  const isLoading = catalog.isPending || effects.isPending
  const rows = isLoading ? undefined : catalog.data
  const texts = effects.data
  const cards = useMemo(
    () =>
      // The user's own cards come first so they win over the catalog's version.
      uniqueCards([
        ...customCards,
        ...(rows ?? []).map((row) => catalogCard(row, texts?.[row.id])),
      ]),
    [customCards, rows, texts]
  )
  const byId = useMemo(
    () => new Map<string, Card>(cards.map((card) => [card.id, card])),
    [cards]
  )

  return {
    cards,
    byId,
    isLoading,
    isError: catalog.isError,
    effectsFailed: effects.isError,
    retry: () => {
      if (catalog.isError) void catalog.refetch()
      if (effects.isError) void effects.refetch()
    },
  }
}
