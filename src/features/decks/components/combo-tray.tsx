import { useRef, useState } from 'react'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { type Card } from '@/features/cards/data/card'
import { DonCard } from '@/features/lethal/components/mat-art'

/** What a dragged card carries to the board: its card number. */
export const CARD_DRAG = 'application/x-card-id'
/** The same for a card of the opponent. */
export const FOE_DRAG = 'application/x-foe-card-id'
/** The same for a pile of DON!!, which carries nothing else. */
export const DON_DRAG = 'application/x-don'

/** A card to choose, with its copies when it is in the deck. */
export type TrayCard = {
  id: string
  card: Card | undefined
  copies?: number
}

/** Cards to drag onto the board or place with a tap. */
export function ComboTray({
  label,
  empty,
  cards,
  foe = false,
  onPlace,
  onPlaceDon,
  className,
}: {
  label: string
  /** Shown when there are no cards. */
  empty: string
  cards: TrayCard[]
  /** Whether these are the opponent's cards. */
  foe?: boolean
  onPlace: (cardId: string) => void
  onPlaceDon: () => void
  className?: string
}) {
  const [dragging, setDragging] = useState(false)
  const dragStart = useRef({ x: 0, y: 0 })
  if (cards.length === 0)
    return (
      <p className='p-6 text-center text-sm text-muted-foreground'>{empty}</p>
    )
  return (
    <ul aria-label={label} className={className}>
      <li className='shrink-0'>
        <button
          type='button'
          draggable
          aria-label='วางกองด้งบนบอร์ด'
          title='กองด้ง วางบนการ์ดเพื่อติดด้งให้การ์ดนั้น'
          className='relative block aspect-[5/7] w-full cursor-grab rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing'
          onClick={onPlaceDon}
          onDragStart={(event) => {
            event.dataTransfer.setData(DON_DRAG, 'don')
            event.dataTransfer.effectAllowed = 'copy'
          }}
        >
          {[
            'start-0 top-0',
            'start-[11%] top-[11%]',
            'start-[22%] top-[22%]',
          ].map((place) => (
            <span
              key={place}
              className={`pointer-events-none absolute size-[78%] drop-shadow-sm ${place}`}
            >
              <DonCard />
            </span>
          ))}
        </button>
      </li>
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
                event.dataTransfer.setData(foe ? FOE_DRAG : CARD_DRAG, id)
                event.dataTransfer.effectAllowed = 'copy'
                dragStart.current = { x: event.clientX, y: event.clientY }
              }}
              // A finger that rests on a card starts a drag too, so the large
              // card goes away only once the drag moves.
              onDrag={({ clientX, clientY }) => {
                const { x, y } = dragStart.current
                if (Math.hypot(clientX - x, clientY - y) > 10) setDragging(true)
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
              {copies !== undefined && (
                <span className='absolute end-1 bottom-1 rounded-md bg-card px-1.5 text-xs leading-5 font-bold tabular-nums shadow'>
                  ×{copies}
                </span>
              )}
            </button>
          </CardHover>
        </li>
      ))}
    </ul>
  )
}
