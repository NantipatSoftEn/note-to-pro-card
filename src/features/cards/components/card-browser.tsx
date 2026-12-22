import { type ReactNode, useDeferredValue, useMemo, useState } from 'react'
import { NotebookPen } from 'lucide-react'
import { useCollection } from '@/stores/collection-store'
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
  CARD_TYPES,
  type CardFilters,
  colorLabel,
  emptyFilters,
  filterCards,
  typeLabel,
} from '../data/card'
import { CardFace } from './card-face'

const PAGE = 48

type CardBrowserProps = {
  cards: Card[]
  onOpen: (card: Card) => void
  /** Controls shown under each card, such as deck copies. */
  renderAction?: (card: Card) => ReactNode
  empty?: string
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
  options: [value: string, text: string][]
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
  renderAction,
  empty = 'ไม่พบการ์ดที่ตรงกับตัวกรอง',
}: CardBrowserProps) {
  const notes = useCollection((state) => state.notes)
  const [filters, setFilters] = useState<CardFilters>(emptyFilters)
  const [limit, setLimit] = useState(PAGE)
  const deferredFilters = useDeferredValue(filters)

  const sets = useMemo(
    () => [...new Set(cards.map((card) => card.setId))].sort(),
    [cards]
  )
  const found = useMemo(
    () => filterCards(cards, deferredFilters),
    [cards, deferredFilters]
  )

  const change = (part: Partial<CardFilters>) => {
    setFilters((current) => ({ ...current, ...part }))
    setLimit(PAGE)
  }

  return (
    <div className='@container space-y-4'>
      <div className='flex flex-wrap gap-2'>
        <Input
          type='search'
          aria-label='ค้นหาการ์ด'
          placeholder='ค้นหาชื่อ รหัส ประเภท หรือเอฟเฟกต์ (ภาษาอังกฤษ)'
          className='min-w-56 flex-1'
          value={filters.query}
          onChange={(event) => change({ query: event.target.value })}
        />
        <FilterSelect
          label='สี'
          value={filters.color}
          onChange={(color) => change({ color: color as CardFilters['color'] })}
          options={CARD_COLORS.map((color) => [color, colorLabel[color]])}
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
      </div>

      <p className='text-sm text-muted-foreground' aria-live='polite'>
        {found.length > 0 ? `พบ ${found.length.toLocaleString()} ใบ` : empty}
      </p>

      <ul className='grid grid-cols-2 gap-x-3 gap-y-5 @md:grid-cols-3 @2xl:grid-cols-4 @4xl:grid-cols-5 @6xl:grid-cols-6'>
        {found.slice(0, limit).map((card) => (
          <li key={card.id} className='min-w-0 space-y-1.5'>
            <button
              type='button'
              className='block w-full rounded-lg outline-offset-2 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring'
              aria-label={`${card.name} ${card.id}`}
              onClick={() => onOpen(card)}
            >
              <CardFace card={card} />
            </button>
            <div className='flex items-center justify-between gap-2 text-xs text-muted-foreground'>
              <span>{card.id}</span>
              {notes[card.id] && (
                <NotebookPen className='size-3.5' aria-label='มีโน้ต' />
              )}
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
