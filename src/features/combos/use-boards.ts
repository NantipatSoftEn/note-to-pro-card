import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useCollection } from '@/stores/collection-store'
import { useSession } from '@/features/account/session'
import {
  fetchSharedBoards,
  SHARED_BOARDS_KEY,
} from '@/features/decks/shared-decks-api'
import { listBoards } from './boards'

/** The combos of the user's private decks and of the shared ones. */
export function useBoards() {
  const isMember = useSession((state) => state.status === 'member')
  const own = useCollection((state) => state.decks)
  const shared = useQuery({
    queryKey: SHARED_BOARDS_KEY,
    queryFn: fetchSharedBoards,
    enabled: isMember,
  })
  const boards = useMemo(
    () => listBoards(own, shared.data ?? []),
    [own, shared.data]
  )
  return { boards, shared }
}
