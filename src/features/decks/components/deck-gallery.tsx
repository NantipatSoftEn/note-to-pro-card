import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { CountBadge } from '@/features/cards/components/count-badge'
import { type Card } from '@/features/cards/data/card'
import { type deckRows } from '../data/rules'

type DeckGalleryProps = {
  rows: ReturnType<typeof deckRows>
  onOpen: (card: Card) => void
}

/** The deck as pictures: the user's photos where there are any. */
export function DeckGallery({ rows, onOpen }: DeckGalleryProps) {
  return (
    <ul className='grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2'>
      {rows.map(({ id, copies, card }) => (
        <li key={id}>
          {card ? (
            <CardHover card={card}>
              <button
                type='button'
                className='relative block w-full rounded-lg outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring'
                aria-label={`${card.name} ${id} ${copies} ใบ`}
                onClick={() => onOpen(card)}
              >
                <CardFace card={card} />
                <CountBadge count={copies} />
              </button>
            </CardHover>
          ) : (
            <div className='relative flex aspect-[63/88] items-center justify-center rounded-lg border border-dashed text-xs'>
              {id}
              <CountBadge count={copies} />
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
