import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { type Deck, useCollection } from '@/stores/collection-store'
import { useSession } from '@/features/account/session'
import {
  DeckGoneError,
  fetchSharedDeck,
  fetchSharedDecks,
  SHARED_DECKS_KEY,
  sharedDeckKey,
} from './shared-decks-api'

export function useSharedDecks() {
  const isMember = useSession((state) => state.status === 'member')
  return useQuery({
    queryKey: SHARED_DECKS_KEY,
    queryFn: fetchSharedDecks,
    enabled: isMember,
  })
}

export const useSharedDeck = (id: string) =>
  useQuery({
    queryKey: sharedDeckKey(id),
    queryFn: () => fetchSharedDeck(id),
    retry: (failures, error) =>
      !(error instanceof DeckGoneError) && failures < 2,
  })

/** The user's private decks, then the shared ones. */
export function useAllDecks(): Deck[] {
  const own = useCollection((state) => state.decks)
  const { data: shared } = useSharedDecks()
  return useMemo(() => {
    const ids = new Set(own.map(({ id }) => id))
    return [...own, ...(shared ?? []).filter(({ id }) => !ids.has(id))]
  }, [own, shared])
}
