import { useRouter } from '@tanstack/react-router'
import { ImageDown, Link2, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { type Deck } from '@/stores/collection-store'
import { downloadBlob } from '@/lib/download'
import { Button } from '@/components/ui/button'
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
}: {
  deck: Deck
  byId: Map<string, Card>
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
      <DropdownMenuTrigger asChild>
        <Button size='sm' variant='outline'>
          <Share2 /> แชร์
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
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
