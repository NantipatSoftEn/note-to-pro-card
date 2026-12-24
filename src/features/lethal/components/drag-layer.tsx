import { createPortal } from 'react-dom'
import { CardFace } from '@/features/cards/components/card-face'
import { type Card } from '@/features/cards/data/card'
import { type Drag } from '../lib/use-drag'
import { DonCard } from './mat-art'

/** What follows the pointer: an arrow for an attack, or the card itself. */
export function DragLayer({
  drag: { source, from, at, over },
  isAttack,
  card,
}: {
  drag: Drag
  isAttack: boolean
  card: Card | undefined
}) {
  if (isAttack) {
    // Bends to one side, so that it does not hide the cards between.
    const middle = {
      x: (from.x + at.x) / 2 + (at.y - from.y) * 0.15,
      y: (from.y + at.y) / 2 - (at.x - from.x) * 0.15,
    }
    const angle = (Math.atan2(at.y - middle.y, at.x - middle.x) * 180) / Math.PI
    const line = `M${from.x} ${from.y}Q${middle.x} ${middle.y} ${at.x} ${at.y}`
    const color = over ? '#dc2626' : '#f59e0b'
    return createPortal(
      <svg
        data-testid='attack-arrow'
        aria-hidden
        className='pointer-events-none fixed inset-0 z-50 h-full w-full drop-shadow-lg'
        fill='none'
        strokeLinecap='round'
      >
        <path d={line} stroke='#fff' strokeWidth='12' />
        <path d={line} stroke={color} strokeWidth='7' />
        <path
          d='M14 0L-14 -15L-7 0L-14 15Z'
          transform={`translate(${at.x} ${at.y}) rotate(${angle})`}
          fill={color}
          stroke='#fff'
          strokeWidth='2.5'
          strokeLinejoin='round'
        />
      </svg>,
      document.body
    )
  }
  return createPortal(
    <div
      aria-hidden
      className='pointer-events-none fixed top-0 left-0 z-50 w-20 drop-shadow-xl'
      style={{
        transform: `translate(${at.x}px, ${at.y}px) translate(-50%, -50%) rotate(4deg)`,
      }}
    >
      {source.startsWith('don-') ? (
        <DonCard className='mx-auto w-14' />
      ) : card ? (
        <CardFace card={card} className='rounded-md' />
      ) : (
        <span className='grid aspect-[63/88] place-items-center rounded-md border bg-muted text-lg'>
          ?
        </span>
      )}
    </div>,
    document.body
  )
}
