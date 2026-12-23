import { type ReactNode } from 'react'
import { Minus, Plus, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { type Card, CARD_TYPES, typeLabel } from '@/features/cards/data/card'
import { hasValue } from '../data/facets'
import { type deckRows, maxCopies } from '../data/rules'
import { type Highlight } from './deck-overview'

type Row = ReturnType<typeof deckRows>[number]

/** One edge for each further copy, up to three, behind the top card. */
const pileShadow = (copies: number) =>
  Array.from({ length: Math.min(copies, 4) - 1 }, (_, i) => {
    const offset = `${(i + 1) * 5}px ${(i + 1) * 5}px 0`
    return `${offset} 0 var(--muted), ${offset} 1px color-mix(in srgb, var(--foreground) 32%, transparent)`
  }).join(', ')

const round =
  'pointer-events-auto grid size-8 place-items-center rounded-full bg-black/70 text-white ring-1 ring-white/40 outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 [&_svg]:size-4'

/** Shown under the mouse or on focus, and always on a touch screen. */
const onHover =
  'transition-opacity [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100'

function Pile({
  row: { id, copies, card },
  dimmed,
  onOpen,
  onCopies,
}: {
  row: Row
  dimmed: boolean
  onOpen: (card: Card) => void
  onCopies: (id: string, copies: number) => void
}) {
  const name = card?.name ?? id
  return (
    <div
      role='group'
      aria-label={`${name} ×${copies}`}
      className={cn(
        'group relative rounded-md transition-opacity',
        dimmed && 'opacity-25'
      )}
      style={{ boxShadow: pileShadow(copies) }}
    >
      {card ? (
        <CardHover card={card}>
          <button
            type='button'
            className='block w-full rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring'
            aria-label={`เปิด ${name}`}
            onClick={() => onOpen(card)}
          >
            <CardFace card={card} className='aspect-[5/7] rounded-md' />
          </button>
        </CardHover>
      ) : (
        <div className='grid aspect-[5/7] place-items-center rounded-md border border-dashed bg-card text-xs'>
          {id}
        </div>
      )}
      <span className='pointer-events-none absolute end-1 top-1 rounded-md bg-card px-1.5 text-xs leading-5 font-bold text-primary tabular-nums shadow ring-1 ring-primary/60 [@media(hover:hover)]:top-auto [@media(hover:hover)]:bottom-1 [@media(hover:hover)]:px-2 [@media(hover:hover)]:py-0.5 [@media(hover:hover)]:text-sm [@media(hover:hover)]:leading-5'>
        ×{copies}
      </span>
      <div
        className={cn(
          'pointer-events-none absolute inset-0 flex flex-wrap items-center justify-center gap-1.5 [@media(hover:none)]:items-end [@media(hover:none)]:pb-1',
          onHover
        )}
      >
        <button
          type='button'
          className={cn(round, 'hover:bg-destructive')}
          aria-label={`ลด ${name}`}
          onClick={() => onCopies(id, copies - 1)}
        >
          <Minus />
        </button>
        <button
          type='button'
          className={cn(
            round,
            'hover:bg-primary hover:text-primary-foreground'
          )}
          aria-label={`เพิ่ม ${name}`}
          disabled={copies >= maxCopies(card)}
          onClick={() => onCopies(id, copies + 1)}
        >
          <Plus />
        </button>
      </div>
    </div>
  )
}

function Slot({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <li className='min-w-0'>
      <p className='h-4 truncate text-[11px] leading-4 font-semibold text-muted-foreground'>
        {label}
      </p>
      {children}
    </li>
  )
}

/** The deck as piles of cards: the Leader, then each type from low cost up. */
export function DeckPiles({
  rows,
  leader,
  leaderId,
  highlight,
  onOpen,
  onCopies,
  onRemoveLeader,
  children,
}: {
  rows: Row[]
  leader: Card | undefined
  leaderId: string | null
  highlight: Highlight | null
  onOpen: (card: Card) => void
  onCopies: (id: string, copies: number) => void
  onRemoveLeader: () => void
  /** The last tile. */
  children?: ReactNode
}) {
  const groups = [
    ...CARD_TYPES.map((type) => ({
      label: typeLabel[type],
      rows: rows.filter((row) => row.card?.type === type),
    })),
    { label: 'ไม่มีข้อมูล', rows: rows.filter((row) => !row.card) },
  ]
  return (
    <ul className='grid grid-cols-3 gap-x-[18px] gap-y-5 @md:grid-cols-4 @xl:grid-cols-6 @3xl:grid-cols-7'>
      <Slot label='ลีดเดอร์'>
        {leaderId ? (
          <div className='group relative'>
            {leader ? (
              <CardHover card={leader}>
                <button
                  type='button'
                  className='block w-full rounded-md ring-1 ring-primary/60 outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  aria-label={`เปิดลีดเดอร์ ${leader.name}`}
                  onClick={() => onOpen(leader)}
                >
                  <CardFace card={leader} className='aspect-[5/7] rounded-md' />
                </button>
              </CardHover>
            ) : (
              <div className='grid aspect-[5/7] place-items-center rounded-md border border-dashed bg-card text-xs'>
                {leaderId}
              </div>
            )}
            <button
              type='button'
              title='เปลี่ยนลีดเดอร์'
              aria-label='เปลี่ยนลีดเดอร์'
              className={cn(
                'absolute -end-2 -top-2 grid size-6 place-items-center rounded-full bg-destructive text-white shadow outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-black',
                onHover
              )}
              onClick={onRemoveLeader}
            >
              <X className='size-3.5' />
            </button>
          </div>
        ) : (
          <div className='grid aspect-[5/7] place-items-center rounded-md border border-dashed border-primary/60 bg-card p-1 text-center text-xs text-muted-foreground'>
            เลือกลีดเดอร์
          </div>
        )}
      </Slot>
      {groups.flatMap((group) => {
        const total = group.rows.reduce((sum, row) => sum + row.copies, 0)
        return group.rows.map((row, index) => (
          <Slot
            key={row.id}
            label={index === 0 ? `${group.label} · ${total}` : undefined}
          >
            <Pile
              row={row}
              dimmed={
                highlight !== null &&
                !(
                  row.card && hasValue(row.card, highlight.key, highlight.value)
                )
              }
              onOpen={onOpen}
              onCopies={onCopies}
            />
          </Slot>
        ))
      })}
      {children && <Slot>{children}</Slot>}
    </ul>
  )
}
