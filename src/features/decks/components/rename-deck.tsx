import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { type Deck, useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

/** A pencil button that opens a form for the deck's name. */
export function RenameDeck({
  deck,
  className,
}: {
  deck: Deck
  className?: string
}) {
  const updateDeck = useCollection((state) => state.updateDeck)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(deck.name)

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setName(deck.name)
        setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button
          size='icon'
          variant='ghost'
          className={className}
          aria-label={`แก้ชื่อเด็ค ${deck.name}`}
        >
          <Pencil />
        </Button>
      </DialogTrigger>
      <DialogContent aria-describedby={undefined} className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>แก้ชื่อเด็ค</DialogTitle>
        </DialogHeader>
        <form
          className='space-y-4'
          onSubmit={(event) => {
            event.preventDefault()
            // An empty name keeps the old one.
            const next = name.trim()
            if (next && next !== deck.name) updateDeck(deck.id, { name: next })
            setOpen(false)
          }}
        >
          <Input
            aria-label='ชื่อเด็ค'
            value={name}
            onFocus={(event) => event.target.select()}
            onChange={(event) => setName(event.target.value)}
          />
          <DialogFooter>
            <Button type='submit'>บันทึกชื่อ</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
