import { createPortal } from 'react-dom'
import { CardFace } from '@/features/cards/components/card-face'
import { type Card } from '@/features/cards/data/card'
import { type Drag } from '../lib/use-drag'
import { AttackArrow } from './attack-arrow'
import { CardBack, DonCard } from './mat-art'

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
  if (isAttack)
    return createPortal(
      <svg
        data-testid='attack-arrow'
        aria-hidden
        className='pointer-events-none fixed inset-0 z-50 h-full w-full drop-shadow-lg'
      >
        <AttackArrow from={from} at={at} color={over ? '#dc2626' : '#f59e0b'} />
      </svg>,
      document.body
    )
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
        <CardBack />
      )}
    </div>,
    document.body
  )
}
