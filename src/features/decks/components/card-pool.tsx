import { useDeferredValue, useMemo, useState } from 'react'
import {
  FlaskConical,
  Info,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import {
  type Card,
  CARD_SORTS,
  type CardSort,
  isSpoiler,
  sortCards,
} from '@/features/cards/data/card'
import { FACET_KEYS, findCards, type Picks } from '../data/facets'
import { FacetFilter } from './facet-filter'
import { dangerPill, pill } from './pill'

const PAGE = 48

type CardPoolProps = {
  cards: Card[]
  leaderId: string | null
  leader: Card | undefined
  countOf: (card: Card) => number
  onPick: (card: Card) => void
  onOpen: (card: Card) => void
}

/** The cards that can go in the deck. A click adds one copy. */
export function CardPool({
  cards,
  leaderId,
  leader,
  countOf,
  onPick,
  onOpen,
}: CardPoolProps) {
  const [query, setQuery] = useState('')
  const [picks, setPicks] = useState<Picks>({})
  const [sort, setSort] = useState<CardSort>('id')
  const [limit, setLimit] = useState(PAGE)
  const words = useDeferredValue(query)
  const found = useMemo(
    () => sortCards(findCards(cards, words, picks), sort),
    [cards, words, picks, sort]
  )
  const picked = Object.values(picks).flat().length

  return (
    <div className='flex flex-col rounded-2xl border bg-card @4xl/builder:absolute @4xl/builder:inset-0'>
      <div className='flex min-h-18 items-center gap-2 border-b p-3'>
        {leader && (
          <button
            type='button'
            className='h-[50px] w-9 shrink-0 overflow-hidden rounded border border-primary/50'
            aria-label={`เปิดลีดเดอร์ ${leader.name}`}
            onClick={() => onOpen(leader)}
          >
            <CardFace card={leader} className='h-full rounded-none border-0' />
          </button>
        )}
        <div className='min-w-0'>
          <p className='text-[13px] leading-tight font-bold text-muted-foreground'>
            {leaderId ? 'ลีดเดอร์' : 'เริ่มจัดเด็ค'}
          </p>
          <p className='truncate text-sm leading-tight'>
            {leader?.name ?? leaderId ?? 'เลือกลีดเดอร์ก่อน'}
          </p>
        </div>
      </div>

      <div className='space-y-2 border-b p-3'>
        <div className='relative'>
          <Search className='pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
          <input
            type='search'
            aria-label='ค้นหาการ์ด'
            placeholder='ค้นหาด้วยชื่อ รหัส หรือเผ่า…'
            className='w-full rounded-full border border-input bg-background py-2.5 ps-10 pe-11 text-sm outline-none placeholder:text-muted-foreground focus:border-primary'
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setLimit(PAGE)
            }}
          />
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label='เรียงการ์ด'
              title='เรียงการ์ด'
              className='absolute end-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring'
            >
              <SlidersHorizontal className='size-4' />
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='deck-theme'>
              <DropdownMenuLabel>เรียงตาม</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={sort}
                onValueChange={(value) => setSort(value as CardSort)}
              >
                {Object.entries(CARD_SORTS).map(([value, text]) => (
                  <DropdownMenuRadioItem key={value} value={value}>
                    {text}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className='flex flex-wrap items-center gap-2'>
          {FACET_KEYS.map((key) => (
            <FacetFilter
              key={key}
              name={key}
              cards={cards}
              value={picks[key] ?? []}
              onChange={(value) => {
                setPicks((current) => ({ ...current, [key]: value }))
                setLimit(PAGE)
              }}
            />
          ))}
          {picked > 0 && (
            <button
              type='button'
              className={dangerPill}
              onClick={() => setPicks({})}
            >
              ล้าง ({picked})
            </button>
          )}
          <span
            className='ms-auto text-xs text-muted-foreground tabular-nums'
            aria-live='polite'
          >
            {found.length.toLocaleString()} ใบ
          </span>
        </div>
      </div>

      <div className='p-3 @4xl/builder:min-h-0 @4xl/builder:flex-1 @4xl/builder:overflow-y-auto'>
        {found.length === 0 && cards.length > 0 && (
          <p className='py-8 text-center text-sm text-muted-foreground'>
            ไม่พบการ์ดที่ตรงกับตัวกรอง
          </p>
        )}
        <ul className='grid grid-cols-3 gap-2 @sm:grid-cols-4'>
          {found.slice(0, limit).map((card) => {
            const count = countOf(card)
            return (
              <li key={card.id} className='group relative'>
                <CardHover card={card}>
                  <button
                    type='button'
                    className='relative block w-full overflow-hidden rounded-lg border bg-muted transition-all outline-none hover:-translate-y-0.5 hover:border-primary focus-visible:ring-2 focus-visible:ring-ring'
                    aria-label={`${card.name} ${card.id}`}
                    onClick={() => onPick(card)}
                  >
                    <CardFace
                      card={card}
                      className='aspect-[5/7] rounded-none border-0'
                    />
                    <span className='absolute inset-0 grid place-items-center text-white opacity-0 transition-opacity group-hover:bg-black/30 group-hover:opacity-100'>
                      <Plus className='size-7 drop-shadow' />
                    </span>
                    {isSpoiler(card) && (
                      <span
                        title='การ์ดยังไม่วางขาย'
                        className='absolute end-1 bottom-[8.5%] rounded-md bg-[#a493ff] p-1 text-[#04121f] shadow ring-1 ring-black/20'
                      >
                        <FlaskConical className='size-3.5' />
                        <span className='sr-only'>สปอยล์</span>
                      </span>
                    )}
                    {count > 0 && (
                      <span className='absolute start-1 bottom-1 rounded-md bg-primary px-1.5 text-xs leading-5 font-bold text-primary-foreground tabular-nums shadow'>
                        ×{count}
                      </span>
                    )}
                  </button>
                </CardHover>
                {/* Beside the card's button, because buttons can't be nested. */}
                <button
                  type='button'
                  className='absolute end-1 top-1 grid size-7 place-items-center rounded-full bg-black/70 text-white transition-opacity outline-none hover:bg-primary focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100'
                  aria-label={`ดูรายละเอียด ${card.name}`}
                  onClick={() => onOpen(card)}
                >
                  <Info className='size-4' />
                </button>
              </li>
            )
          })}
        </ul>
        {found.length > limit && (
          <div className='pt-3 text-center'>
            <button
              type='button'
              className={pill()}
              onClick={() => setLimit((current) => current + PAGE)}
            >
              แสดงเพิ่ม
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
