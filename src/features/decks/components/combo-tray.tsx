import { useState } from 'react'
import { cn } from '@/lib/utils'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { type Card } from '@/features/cards/data/card'
import { type deckRows } from '../data/rules'

/** What a dragged card carries to the board: its card number. */
export const CARD_DRAG = 'application/x-card-id'

/** The deck's own cards, to drag onto the board or place with a tap. */
export function ComboTray({
  leader,
  rows,
  onPlace,
  className,
}: {
  leader: Card | undefined
  rows: ReturnType<typeof deckRows>
  onPlace: (cardId: string) => void
  className?: string
}) {
  const [dragging, setDragging] = useState(false)
  const cards = [
    ...(leader ? [{ id: leader.id, card: leader, copies: 1 }] : []),
    ...rows,
  ]
  if (cards.length === 0)
    return (
      <p className='p-6 text-center text-sm text-muted-foreground'>
        ใส่การ์ดในเด็คก่อน แล้วค่อยมาจัดคอมโบ
      </p>
    )
  return (
    <ul aria-label='การ์ดในเด็คนี้' className={className}>
      {cards.map(({ id, card, copies }) => (
        <li key={id} className='shrink-0'>
          <CardHover card={card} hidden={dragging}>
            <button
              type='button'
              draggable
              aria-label={`วาง ${card?.name ?? id} บนบอร์ด`}
              className='relative block w-full cursor-grab overflow-hidden rounded-lg border bg-muted outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing'
              onClick={() => onPlace(id)}
              onDragStart={(event) => {
                event.dataTransfer.setData(CARD_DRAG, id)
                event.dataTransfer.effectAllowed = 'copy'
                setDragging(true)
              }}
              onDragEnd={() => setDragging(false)}
            >
              {card ? (
                <CardFace
                  card={card}
                  className='pointer-events-none aspect-[5/7] rounded-none border-0'
                />
              ) : (
                <span className='grid aspect-[5/7] place-items-center text-xs'>
                  {id}
                </span>
              )}
              <span
                className={cn(
                  'absolute end-1 bottom-1 rounded-md bg-card px-1.5 text-xs leading-5 font-bold tabular-nums shadow',
                  id === leader?.id && 'hidden'
                )}
              >
                ×{copies}
              </span>
            </button>
          </CardHover>
        </li>
      ))}
    </ul>
  )
}
