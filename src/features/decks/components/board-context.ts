import { createContext, useContext } from 'react'
import { cn } from '@/lib/utils'
import { type Card } from '@/features/cards/data/card'
import { type Combo } from '../data/combos'

export type BoardActions = {
  byId: Map<string, Card>
  inDeck: (cardId: string, foe?: boolean) => boolean
  onChange: (change: (combo: Combo) => Combo) => void
  onOpen: (card: Card) => void
  select: (id: string) => void
  /** Only shows the board. */
  readOnly?: boolean
  /** What cannot be moved or deleted. */
  locked: ReadonlySet<string>
}
export const BoardContext = createContext<BoardActions | null>(null)
export const useBoard = () => useContext(BoardContext)!

export const round =
  'nodrag nopan absolute z-10 grid size-7 place-items-center rounded-full bg-black/70 text-white ring-1 ring-white/40 outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4'
/** A button on the paper of a note or a box. */
export const paperButton =
  'nodrag nopan grid size-7 shrink-0 place-items-center rounded-lg text-stone-900 outline-none hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-stone-900 [&_svg]:size-4'
/** Shown under the mouse, on focus or when selected with a tap. */
export const onHover = (selected: boolean) =>
  cn(
    'transition-opacity',
    !selected &&
      'pointer-events-none opacity-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100'
  )
