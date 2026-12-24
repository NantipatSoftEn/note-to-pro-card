import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import {
  type Card,
  CARD_COLORS,
  type CardFilters,
  colorHex,
  colorLabel,
  emptyFilters,
  filterCards,
  type MissingCards,
} from '../data/card'

function Tile({
  label,
  count,
  note,
  color,
  active,
  onClick,
}: {
  label: string
  note?: string
  count: number
  color?: string
  active: boolean
  onClick: () => void
}) {
  return (
    <button
      type='button'
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-lg border bg-card p-3 text-start transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring',
        active && 'border-primary ring-1 ring-primary'
      )}
    >
      <span className='flex items-center gap-1.5 text-xs text-muted-foreground'>
        {color && (
          <span
            aria-hidden
            className='size-2.5 shrink-0 rounded-full ring-1 ring-border'
            style={{ background: color }}
          />
        )}
        {label}
      </span>{' '}
      <span className='block text-xl font-semibold'>
        {count.toLocaleString()}
        {note && (
          <span className='text-xs font-normal text-muted-foreground'>
            {' '}
            {note}
          </span>
        )}
      </span>
    </button>
  )
}

/**
 * Numbers of the cards that match the filters. A click on a tile filters the
 * list below, and its number is how many cards the click shows. So the color
 * tiles ignore the picked color, and the other tiles what is picked in theirs.
 */
export function CardOverview({
  cards,
  found,
  missing,
  filters,
  countedFilters,
  onChange,
}: {
  cards: Card[]
  /** How many cards match the filters. */
  found: number
  missing: MissingCards
  filters: CardFilters
  /** The filters to count with, which may lag behind while typing. */
  countedFilters: CardFilters
  onChange: (part: Partial<CardFilters>) => void
}) {
  // A card with two colors counts for both, as in the color filter.
  const colors = useMemo(() => {
    const anyColor = filterCards(
      cards,
      { ...countedFilters, color: 'all' },
      missing
    )
    return CARD_COLORS.map((color) => ({
      color,
      count: anyColor.filter((card) => card.colors.includes(color)).length,
    }))
  }, [cards, countedFilters, missing])
  const lacking = useMemo(() => {
    const any = filterCards(cards, { ...countedFilters, missing: 'all' })
    const count = (ids: Set<string>) =>
      any.filter((card) => ids.has(card.id)).length
    return {
      picture: count(missing.picture),
      thaiEffect: count(missing.thaiEffect),
    }
  }, [cards, countedFilters, missing])
  const unfiltered = Object.entries(filters).every(([key, value]) =>
    Array.isArray(value)
      ? value.length === 0
      : value === emptyFilters[key as keyof CardFilters]
  )
  const toggleMissing = (what: keyof MissingCards) =>
    onChange({ missing: filters.missing === what ? 'all' : what })

  return (
    <section aria-label='ภาพรวมคลังการ์ด' className='space-y-2'>
      <div className='grid grid-cols-2 gap-2 *:first:col-span-2 @md:grid-cols-3 @md:*:first:col-span-1'>
        <Tile
          label={unfiltered ? 'การ์ดทั้งหมด' : 'การ์ดที่ตรงตัวกรอง'}
          count={found}
          note={
            unfiltered
              ? undefined
              : `จาก ${cards.length.toLocaleString()} กดเพื่อล้างตัวกรอง`
          }
          active={unfiltered}
          onClick={() => onChange(emptyFilters)}
        />
        <Tile
          label='ยังไม่มีรูป'
          count={lacking.picture}
          active={filters.missing === 'picture'}
          onClick={() => toggleMissing('picture')}
        />
        <Tile
          label='ยังไม่มีเอฟเฟกต์ภาษาไทย'
          count={lacking.thaiEffect}
          active={filters.missing === 'thaiEffect'}
          onClick={() => toggleMissing('thaiEffect')}
        />
      </div>
      <div className='grid grid-cols-3 gap-2 @2xl:grid-cols-6'>
        {colors.map(({ color, count }) => (
          <Tile
            key={color}
            label={colorLabel[color]}
            count={count}
            color={colorHex[color]}
            active={filters.color === color}
            onClick={() =>
              onChange({ color: filters.color === color ? 'all' : color })
            }
          />
        ))}
      </div>
      <p className='text-xs text-muted-foreground'>
        การ์ดสองสีนับในทั้งสองสี กดที่ช่องเพื่อกรองการ์ดด้านล่าง
      </p>
    </section>
  )
}
