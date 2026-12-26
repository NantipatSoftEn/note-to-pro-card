import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { type Deck } from '@/stores/collection-store'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { shareWithEveryone } from '../lib/move-decks'
import { SHARED_DECKS_KEY } from '../shared-decks-api'

/** Asks before a private deck moves to the list of all members. */
export function ShareWithEveryone({
  deck,
  onClose,
  onShared,
}: {
  /** The deck to move. Null keeps the question closed. */
  deck: Deck | null
  onClose: () => void
  /** Runs before the page of the shared deck opens. */
  onShared?: () => void
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const share = useMutation({
    mutationFn: async (deck: Deck) => {
      await shareWithEveryone(deck)
      return deck.id
    },
    onSuccess: (deckId) => {
      toast.success('ย้ายไปเด็คทุกคนแล้ว')
      void queryClient.invalidateQueries({ queryKey: SHARED_DECKS_KEY })
      onShared?.()
      onClose()
      void navigate({ to: '/decks/everyone/$deckId', params: { deckId } })
    },
    onError: () => toast.error('ย้ายเด็คไม่สำเร็จ ลองใหม่อีกครั้ง'),
  })
  return (
    <ConfirmDialog
      open={deck !== null}
      onOpenChange={(open) => !open && onClose()}
      title='ย้ายไปเด็คทุกคน?'
      desc={`สมาชิกทุกคนจะเห็นและแก้ "${deck?.name ?? ''}" ได้ รวมโน้ต คอมโบ และแผนเจอเด็คอื่น`}
      cancelBtnText='ยกเลิก'
      confirmText='ย้ายไปเด็คทุกคน'
      isLoading={share.isPending}
      handleConfirm={() => deck && share.mutate(deck)}
    />
  )
}
