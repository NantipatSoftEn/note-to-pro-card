import {
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  useEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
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

/** How long a finger rests on a card before the Thai card opens. */
const HOLD = 400
/** How far the finger may slip meanwhile. Further is a scroll. */
const SLOP = 10

/** Tells when a finger is held on an element, and drops the click after it. */
function useHold(onHold: () => void) {
  const timer = useRef<number>(undefined)
  const start = useRef({ x: 0, y: 0 })
  const isTouch = useRef(false)
  const wasHeld = useRef(false)

  const cancel = () => window.clearTimeout(timer.current)
  useEffect(() => cancel, [])

  return {
    onPointerDown: (event: PointerEvent) => {
      cancel()
      wasHeld.current = false
      isTouch.current = event.pointerType === 'touch'
      if (!isTouch.current || !event.isPrimary) return
      start.current = { x: event.clientX, y: event.clientY }
      timer.current = window.setTimeout(() => {
        wasHeld.current = true
        onHold()
      }, HOLD)
    },
    onPointerMove: ({ clientX, clientY }: PointerEvent) => {
      const { x, y } = start.current
      if (Math.hypot(clientX - x, clientY - y) > SLOP) cancel()
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onClickCapture: (event: MouseEvent) => {
      if (!wasHeld.current) return
      wasHeld.current = false
      event.preventDefault()
      event.stopPropagation()
    },
    onContextMenu: (event: MouseEvent) => {
      if (isTouch.current) event.preventDefault()
    },
  }
}

/** The Thai card in the middle of the screen until the next tap. */
function HeldCard({ card, onClose }: { card: Card; onClose: () => void }) {
  // The browser may count the finger that opened it, once lifted, as a click.
  const isPressed = useRef(false)
  return createPortal(
    <div
      role='dialog'
      aria-label={`การ์ดไทย ${card.name}`}
      // Takes the tap even over a dialog, which turns off the page behind it.
      className='pointer-events-auto fixed inset-0 z-[60] grid animate-in touch-none place-items-center bg-black/50 fade-in-0 select-none [-webkit-touch-callout:none]'
      onPointerDown={() => {
        isPressed.current = true
      }}
      onClick={(event) => {
        event.stopPropagation()
        if (isPressed.current) onClose()
      }}
    >
      <div className='w-[min(24rem,calc(100vw-2rem),calc((100svh-2rem)*63/88))]'>
        <ThaiCard card={card} />
      </div>
    </div>,
    document.body
  )
}

/**
 * Shows a large Thai version of the card: beside the element under the mouse,
 * or over the page when a finger is held on the element.
 */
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
  const [held, setHeld] = useState(false)
  const holdProps = useHold(() => setHeld(true))
  // Closed for good, so that it does not come back after the drag.
  if (held && hidden) setHeld(false)

  if (!card) return children
  return (
    <HoverCard openDelay={150} closeDelay={0}>
      <HoverCardTrigger
        asChild
        // iOS would select the text or offer to save the picture.
        className='select-none [-webkit-touch-callout:none] [&_img]:[-webkit-user-drag:none]'
        {...holdProps}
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
      {held && <HeldCard card={card} onClose={() => setHeld(false)} />}
    </HoverCard>
  )
}
