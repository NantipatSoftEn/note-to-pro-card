import { useDeferredValue, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { type Card } from '@/features/cards/data/card'
import { findCards } from '../data/facets'
import { type deckRows, matchesLeader } from '../data/rules'
import { ComboTray, type TrayCard } from './combo-tray'
import { pill } from './pill'

/** Enough to choose from. A search finds the rest. */
const LIMIT = 60

type Rows = ReturnType<typeof deckRows>
type Foe = {
  leader: Card | undefined
  /** The cards of the opposing deck, when it is one of the user's own. */
  rows: Rows | undefined
  /** Every card there is, to search through when the deck is not known. */
  cards: Card[]
}

const withLeader = (leader: Card | undefined, rows: Rows): TrayCard[] => [
  ...(leader ? [{ id: leader.id, card: leader }] : []),
  ...rows,
]

function FoeTray({
  foe: { leader, cards },
  onPlace,
  onPlaceDon,
  className,
}: {
  foe: Foe
  onPlace: (cardId: string) => void
  onPlaceDon: () => void
  className?: string
}) {
  const [query, setQuery] = useState('')
  const words = useDeferredValue(query)
  const usable = useMemo(
    () =>
      cards.filter(
        (card) => card.type !== 'Leader' && matchesLeader(card, leader)
      ),
    [cards, leader]
  )
  const found = useMemo(
    () => findCards(usable, words, {}).slice(0, LIMIT),
    [usable, words]
  )
  const shown: TrayCard[] = [
    ...(leader && !words.trim() ? [leader] : []),
    ...found,
  ].map((card) => ({ id: card.id, card }))
  return (
    <>
      <div className='relative px-3 pt-3'>
        <Search className='pointer-events-none absolute start-6 top-1/2 mt-1.5 size-4 -translate-y-1/2 text-muted-foreground' />
        <input
          type='search'
          aria-label='ค้นหาการ์ดคู่แข่ง'
          placeholder='ค้นหาการ์ดคู่แข่ง…'
          className='h-9 w-full rounded-full border border-input bg-background ps-9 pe-3 text-sm outline-none focus:border-primary'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <ComboTray
        label='การ์ดคู่แข่ง'
        empty='ไม่พบการ์ดที่ค้นหา'
        cards={shown}
        foe
        onPlace={onPlace}
        onPlaceDon={onPlaceDon}
        className={className}
      />
    </>
  )
}

/** The cards for a board: the deck's own, and the opponent's if there is one. */
export function BoardTray({
  leader,
  rows,
  foe,
  onPlace,
  onPlaceDon,
  className,
}: {
  leader: Card | undefined
  rows: Rows
  foe?: Foe
  onPlace: (cardId: string, foe: boolean) => void
  onPlaceDon: () => void
  className?: string
}) {
  const [side, setSide] = useState<'own' | 'foe'>('own')
  return (
    <>
      {foe && (
        <div
          role='group'
          aria-label='ฝั่งของการ์ด'
          className='flex gap-2 px-3 pt-3'
        >
          {(
            [
              ['own', 'เด็คเรา'],
              ['foe', 'คู่แข่ง'],
            ] as const
          ).map(([value, text]) => (
            <button
              key={value}
              type='button'
              aria-pressed={side === value}
              className={cn(pill(side === value), 'flex-1 justify-center')}
              onClick={() => setSide(value)}
            >
              {text}
            </button>
          ))}
        </div>
      )}
      {foe?.rows && side === 'foe' ? (
        <ComboTray
          label='การ์ดคู่แข่ง'
          empty='เด็คคู่แข่งยังไม่มีการ์ด'
          cards={withLeader(foe.leader, foe.rows)}
          foe
          onPlace={(cardId) => onPlace(cardId, true)}
          onPlaceDon={onPlaceDon}
          className={className}
        />
      ) : foe && side === 'foe' ? (
        <FoeTray
          // Another opponent starts with an empty search.
          key={foe.leader?.id}
          foe={foe}
          onPlace={(cardId) => onPlace(cardId, true)}
          onPlaceDon={onPlaceDon}
          className={className}
        />
      ) : (
        <ComboTray
          label='การ์ดในเด็คนี้'
          empty='ใส่การ์ดในเด็คก่อน แล้วค่อยมาจัดคอมโบ'
          cards={withLeader(leader, rows)}
          onPlace={(cardId) => onPlace(cardId, false)}
          onPlaceDon={onPlaceDon}
          className={className}
        />
      )}
    </>
  )
}
