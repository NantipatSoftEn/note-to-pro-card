import { type ReactNode, useDeferredValue, useMemo, useState } from 'react'
import { Info, NotebookPen } from 'lucide-react'
import { useCollection } from '@/stores/collection-store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  type Card,
  CARD_COLORS,
  CARD_SORTS,
  CARD_TYPES,
  type CardFilters,
  type CardSort,
  colorLabel,
  emptyFilters,
  filterCards,
  isSpoiler,
  sortCards,
  typeLabel,
} from '../data/card'
import { useMissingCards } from '../data/missing'
import { thaiName } from '../data/thai'
import { CardFace } from './card-face'
import { CardHover } from './card-hover'
import { CardOverview } from './card-overview'
import { CountBadge } from './count-badge'
import { EffectFilter, TraitFilter } from './multi-filter'
import { ValueIcon } from './value-icon'

const PAGE = 48

type CardBrowserProps = {
  cards: Card[]
  onOpen: (card: Card) => void
  /** What a click on a card does. Without it, a click opens the card. */
  onPick?: (card: Card) => void
  /** Number shown on the card, such as copies in the deck. */
  countOf?: (card: Card) => number
  /** Controls shown under each card, such as deck copies. */
  renderAction?: (card: Card) => ReactNode
  empty?: string
  /** Shows card totals and the filter for cards that lack something. */
  showOverview?: boolean
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: [value: string, text: ReactNode][]
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className='min-w-28'>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value='all'>{label}: ทั้งหมด</SelectItem>
        {options.map(([option, text]) => (
          <SelectItem key={option} value={option}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function CardBrowser({
  cards,
  onOpen,
  onPick,
  countOf,
  renderAction,
  empty = 'ไม่พบการ์ดที่ตรงกับตัวกรอง',
  showOverview = false,
}: CardBrowserProps) {
  const notes = useCollection((state) => state.notes)
  const [filters, setFilters] = useState<CardFilters>(emptyFilters)
  const [sort, setSort] = useState<CardSort>('id')
  const [limit, setLimit] = useState(PAGE)
  const deferredFilters = useDeferredValue(filters)

  const sets = useMemo(
    () => [...new Set(cards.map((card) => card.setId))].sort(),
    [cards]
  )
  const missing = useMissingCards(cards, showOverview)
  const found = useMemo(
    () => sortCards(filterCards(cards, deferredFilters, missing), sort),
    [cards, deferredFilters, missing, sort]
  )

  const change = (part: Partial<CardFilters>) => {
    setFilters((current) => ({ ...current, ...part }))
    setLimit(PAGE)
  }

  return (
    <div className='@container space-y-4'>
      {showOverview && cards.length > 0 && (
        <CardOverview
          cards={cards}
          found={found.length}
          missing={missing}
          filters={filters}
          countedFilters={deferredFilters}
          onChange={change}
        />
      )}
      <div className='flex flex-wrap gap-2'>
        <Input
          type='search'
          aria-label='ค้นหาการ์ด'
          placeholder='ค้นหาไทยหรืออังกฤษ'
          className='min-w-56 flex-1'
          value={filters.query}
          onChange={(event) => change({ query: event.target.value })}
        />
        <FilterSelect
          label='สี'
          value={filters.color}
          onChange={(color) => change({ color: color as CardFilters['color'] })}
          options={CARD_COLORS.map((color) => [
            color,
            <>
              <ValueIcon kind='color' value={color} />
              {colorLabel[color]}
            </>,
          ])}
        />
        <FilterSelect
          label='ชนิด'
          value={filters.type}
          onChange={(type) => change({ type: type as CardFilters['type'] })}
          options={CARD_TYPES.map((type) => [type, typeLabel[type]])}
        />
        <FilterSelect
          label='ชุด'
          value={filters.set}
          onChange={(set) => change({ set })}
          options={sets.map((set) => [set, set])}
        />
        <FilterSelect
          label='คอสต์'
          value={filters.cost}
          onChange={(cost) => change({ cost })}
          options={Array.from({ length: 11 }, (_, cost) => [
            String(cost),
            `คอสต์ ${cost}${cost === 10 ? ' ขึ้นไป' : ''}`,
          ])}
        />
        <FilterSelect
          label='เคาน์เตอร์'
          value={filters.counter}
          onChange={(counter) => change({ counter })}
          options={[
            ['2000', 'เคาน์เตอร์ +2000'],
            ['1000', 'เคาน์เตอร์ +1000'],
            ['0', 'ไม่มีเคาน์เตอร์'],
          ]}
        />
        <TraitFilter
          cards={cards}
          value={filters.traits}
          onChange={(traits) => change({ traits })}
        />
        <EffectFilter
          cards={cards}
          value={filters.effects}
          onChange={(effects) => change({ effects })}
        />
        {showOverview && (
          <FilterSelect
            label='ข้อมูลที่ขาด'
            value={filters.missing}
            onChange={(value) =>
              change({ missing: value as CardFilters['missing'] })
            }
            options={[
              ['picture', 'ยังไม่มีรูป'],
              ['thaiEffect', 'ยังไม่มีเอฟเฟกต์ภาษาไทย'],
            ]}
          />
        )}
        <Select
          value={sort}
          onValueChange={(value) => setSort(value as CardSort)}
        >
          <SelectTrigger aria-label='เรียงตาม'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(CARD_SORTS).map(([value, text]) => (
              <SelectItem key={value} value={value}>
                เรียงตาม{text}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <p className='text-sm text-muted-foreground' aria-live='polite'>
        {found.length > 0 ? `พบ ${found.length.toLocaleString()} ใบ` : empty}
      </p>

      <ul className='grid grid-cols-2 gap-x-3 gap-y-5 @md:grid-cols-3 @2xl:grid-cols-4 @4xl:grid-cols-5 @6xl:grid-cols-6'>
        {found.slice(0, limit).map((card) => (
          <li key={card.id} className='min-w-0 space-y-1.5'>
            <CardHover card={card}>
              <button
                type='button'
                className='relative block w-full rounded-lg outline-offset-2 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring'
                aria-label={`${card.name} ${card.id}`}
                onClick={() => (onPick ?? onOpen)(card)}
              >
                <CardFace card={card} />
                {isSpoiler(card) && (
                  <Badge className='absolute start-1 top-1 ring-2 ring-background'>
                    สปอยล์
                  </Badge>
                )}
                <CountBadge count={countOf?.(card) ?? 0} />
              </button>
            </CardHover>
            <div className='flex items-center justify-between gap-2 text-xs text-muted-foreground'>
              <span>{card.id}</span>
              <span className='flex items-center gap-1'>
                {notes[card.id] && (
                  <NotebookPen className='size-3.5' aria-label='มีโน้ต' />
                )}
                {onPick && (
                  <Button
                    size='icon'
                    variant='ghost'
                    className='size-7'
                    aria-label={`ดูรายละเอียด ${card.name}`}
                    onClick={() => onOpen(card)}
                  >
                    <Info />
                  </Button>
                )}
              </span>
            </div>
            <div className='text-xs' title={card.name}>
              <p className='truncate font-medium'>{card.name}</p>
              <p className='truncate text-muted-foreground'>
                {thaiName(card.name)}
              </p>
            </div>
            {renderAction?.(card)}
          </li>
        ))}
      </ul>

      {found.length > limit && (
        <div className='text-center'>
          <Button
            variant='outline'
            onClick={() => setLimit((current) => current + PAGE)}
          >
            แสดงเพิ่ม
          </Button>
        </div>
      )}
    </div>
  )
}
