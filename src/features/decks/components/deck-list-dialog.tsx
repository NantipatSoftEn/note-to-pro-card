import { type ReactNode, useState } from 'react'
import { toast } from 'sonner'
import { type Deck } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { type Card } from '@/features/cards/data/card'
import { parseDeckList, toDeckList } from '../data/rules'

export function DeckListDialog({
  deck,
  byId,
  onApply,
  children,
}: {
  deck: Deck
  byId: Map<string, Card>
  onApply: (list: Pick<Deck, 'leaderId' | 'cards'>) => void
  /** The button that opens the dialog. */
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success('คัดลอกแล้ว')
    } catch {
      toast.error('คัดลอกไม่สำเร็จ เลือกข้อความแล้วคัดลอกเอง')
    }
  }

  const apply = () => {
    const list = parseDeckList(text, byId)
    if (!list.leaderId && Object.keys(list.cards).length === 0) {
      toast.error('ไม่พบรายการการ์ด ใช้รูปแบบ 4xOP01-016 บรรทัดละใบ')
      return
    }
    onApply({
      leaderId: list.leaderId ?? deck.leaderId,
      cards: list.cards,
    })
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) setText(toDeckList(deck))
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className='deck-theme'>
        <DialogHeader>
          <DialogTitle>นำเข้า / ส่งออกเด็ค</DialogTitle>
          <DialogDescription>
            คัดลอกไปแชร์ หรือวางรายการใหม่แบบ 4xOP01-016
            บรรทัดละใบเพื่อแทนเด็คนี้
          </DialogDescription>
        </DialogHeader>
        <Textarea
          aria-label='รายการเด็ค'
          className='max-h-80 font-mono text-sm'
          rows={12}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <DialogFooter>
          <Button variant='outline' onClick={() => void copy()}>
            คัดลอก
          </Button>
          <Button onClick={apply}>ใช้รายการนี้</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
