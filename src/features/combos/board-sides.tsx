import { CardFace } from '@/features/cards/components/card-face'
import { type Card } from '@/features/cards/data/card'
import { type Board, type Side } from './boards'

function SideName({ side, byId }: { side: Side; byId: Map<string, Card> }) {
  const leader = byId.get(side.leaderId ?? '')
  return (
    <span className='flex min-w-0 items-center gap-2'>
      {leader && (
        <span className='h-10 w-7 shrink-0 overflow-hidden rounded-[4px]'>
          <CardFace card={leader} className='h-full rounded-none border-0' />
        </span>
      )}
      <span className='line-clamp-2 min-w-0 text-sm wrap-anywhere'>
        {side.name || 'ไม่มีชื่อ'}
      </span>
    </span>
  )
}

/** The deck a combo is from, and the one it is played against. */
export function BoardSides({
  board: { own, foe },
  byId,
}: {
  board: Board
  byId: Map<string, Card>
}) {
  return (
    <div className='flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1'>
      <SideName side={own} byId={byId} />
      {foe && (
        <>
          <span className='text-xs font-bold text-red-600 dark:text-red-400'>
            เจอ
          </span>
          <SideName side={foe} byId={byId} />
        </>
      )}
    </div>
  )
}
