import { type ReactNode } from 'react'
import { useRouter } from '@tanstack/react-router'
import { ImageDown, Link2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { type Deck } from '@/stores/collection-store'
import { downloadBlob } from '@/lib/download'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { type Card } from '@/features/cards/data/card'
import { toCardParam } from '../data/rules'
import { drawDeckImage } from '../lib/deck-image'

export function ShareDeck({
  deck,
  byId,
  onShareWithEveryone,
  children,
}: {
  deck: Deck
  byId: Map<string, Card>
  /** Missing for a deck that everyone already has. */
  onShareWithEveryone?: () => void
  /** The button that opens the menu. */
  children: ReactNode
}) {
  const router = useRouter()

  const copyLink = async () => {
    // The link holds the whole deck, so it works without an account.
    const { href } = router.buildLocation({
      to: '/decks/shared',
      search: {
        name: deck.name,
        leader: deck.leaderId ?? undefined,
        cards: toCardParam(deck),
      },
    })
    try {
      await navigator.clipboard.writeText(window.location.origin + href)
      toast.success('คัดลอกลิงก์เด็คแล้ว')
    } catch {
      toast.error('คัดลอกลิงก์ไม่สำเร็จ')
    }
  }

  const saveImage = async () => {
    try {
      const name = deck.name.replace(/[\\/:*?"<>|]/g, '').trim() || 'deck'
      downloadBlob(await drawDeckImage(deck, byId), `${name}.png`)
    } catch {
      toast.error('สร้างรูปเด็คไม่สำเร็จ')
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{children}</DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        {onShareWithEveryone && (
          <DropdownMenuItem onSelect={onShareWithEveryone}>
            <Users /> ย้ายไปเด็คทุกคน
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={() => void copyLink()}>
          <Link2 /> คัดลอกลิงก์เด็ค
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void saveImage()}>
          <ImageDown /> บันทึกเป็นรูป
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
