import { type ReactElement } from 'react'
import { useCollection } from '@/stores/collection-store'
import { cn } from '@/lib/utils'
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card'
import { type Card, colorHex } from '../data/card'
import { thaiName, thaiTraits } from '../data/thai'
import { CardFace } from './card-face'
import { EffectText } from './effect-view'

/** The card with its Thai text laid over the places of the printed text. */
function ThaiCard({ card }: { card: Card }) {
  const ownThai = useCollection((state) => state.notes[card.id]?.thai)
  const color = card.colors[0]
  const traits = thaiTraits(card.traits)

  return (
    <div className='relative overflow-hidden rounded-xl shadow-2xl'>
      <CardFace card={card} fullSize className='rounded-xl' />
      {/* Grows upwards from the bottom of the printed effect. */}
      <div className='absolute inset-x-[5%] bottom-[17%] flex max-h-[80%] min-h-[25%] flex-col rounded-lg border-2 border-neutral-900 bg-white/95 text-[13px] leading-[1.55] text-neutral-950'>
        <div className='space-y-0.5 overflow-hidden px-2.5 pt-2'>
          {ownThai ? (
            <p className='whitespace-pre-wrap'>{ownThai}</p>
          ) : (
            <EffectText effect={card.effect} />
          )}
        </div>
        <span className='ms-auto mt-auto flex shrink-0 items-center gap-1 rounded-tl-md rounded-br-md bg-neutral-900 px-1.5 text-[11px] font-semibold text-white'>
          <span
            aria-hidden
            className='size-3 rounded-full bg-[linear-gradient(#d22_0_17%,#fff_17%_33%,#223a8f_33%_67%,#fff_67%_83%,#d22_83%)]'
          />
          ไทย
        </span>
      </div>
      <div className='absolute inset-x-[20%] bottom-[2.5%] flex flex-col text-center'>
        <div
          className='rounded-md border border-white/60 px-3 py-0.5 leading-tight shadow'
          style={{
            background: color ? colorHex[color] : '#3b3f46',
            color: color === 'Yellow' ? '#000' : '#fff',
          }}
        >
          <p className='truncate text-sm font-bold'>{card.name}</p>
          <p className='truncate text-[11px]'>{thaiName(card.name)}</p>
        </div>
        {traits && (
          <p className='truncate rounded-full border border-white/60 bg-neutral-900 px-3 text-[11px] text-white'>
            {traits}
          </p>
        )}
      </div>
    </div>
  )
}

/** Shows a large Thai version of the card beside the element under the mouse. */
export function CardHover({
  card,
  hidden = false,
  children,
}: {
  card: Card | undefined
  /** Keeps it out of sight, for example while the card is being dragged. */
  hidden?: boolean
  children: ReactElement
}) {
  if (!card) return children
  return (
    <HoverCard openDelay={150} closeDelay={0}>
      <HoverCardTrigger
        asChild
        // Only the keyboard opens it by focus, not a sheet that gives it back.
        onFocus={(event) => {
          if (!event.currentTarget.matches(':focus-visible'))
            event.preventDefault()
        }}
      >
        {children}
      </HoverCardTrigger>
      <HoverCardContent
        side='right'
        sideOffset={12}
        collisionPadding={8}
        // The mouse passes through it to the cards below.
        className={cn(
          'pointer-events-none w-[min(22rem,calc((100vh-1rem)*63/88))]',
          hidden && 'hidden'
        )}
      >
        <ThaiCard card={card} />
      </HoverCardContent>
    </HoverCard>
  )
}
