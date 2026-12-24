import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { ValueIcon } from '@/features/cards/components/value-icon'
import { type Card, type CardColor, colorHex } from '@/features/cards/data/card'
import { countValues, type FacetKey, facetText } from '../data/facets'
import { type DeckStats } from '../data/rules'

export type Highlight = { key: FacetKey; value: string }

type StatProps = {
  stat: Highlight
  count: number
  active: Highlight | null
  onSelect: (stat: Highlight | null) => void
  className?: string
  children: ReactNode
}

/** One number. A click highlights its cards in the deck. */
function Stat({
  stat,
  count,
  active,
  onSelect,
  className,
  children,
}: StatProps) {
  const pressed = active?.key === stat.key && active.value === stat.value
  const label = `${facetText(stat.key, stat.value)} ${count} ใบ`
  return (
    <button
      type='button'
      aria-pressed={pressed}
      aria-label={stat.key === 'cost' ? `คอสต์ ${label}` : label}
      disabled={count === 0}
      onClick={() => onSelect(pressed ? null : stat)}
      className={cn(
        'rounded-md transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring enabled:hover:bg-primary/10 aria-pressed:bg-primary/15',
        className
      )}
    >
      {children}
    </button>
  )
}

function Section({
  title,
  className,
  children,
}: {
  title: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section className={cn('min-w-0', className)}>
      <h3 className='mb-2.5 flex items-baseline gap-3 text-[13px] leading-tight font-bold text-muted-foreground'>
        {title}
      </h3>
      {children}
    </section>
  )
}

/** The deck in numbers: costs, colors, types, counters, traits and effects. */
export function DeckOverview({
  rows,
  averageCost,
  active,
  onSelect,
}: {
  rows: { card: Card; copies: number }[]
  averageCost: DeckStats['averageCost']
  active: Highlight | null
  onSelect: (stat: Highlight | null) => void
}) {
  const costs = countValues(rows, 'cost')
  const colors = countValues(rows, 'color')
  const types = countValues(rows, 'type')
  const counters = countValues(rows, 'counter')
  const triggers = countValues(rows, 'keyword').get('Trigger') ?? 0
  const traits = [...countValues(rows, 'trait')].sort(([, a], [, b]) => b - a)
  const effects = [...countValues(rows, 'effect')].sort(([, a], [, b]) => b - a)
  const highestCost = Math.max(1, ...costs.values())
  const highestColor = Math.max(1, ...colors.values())
  const shared = { active, onSelect }

  const line = (stat: Highlight, count: number) => (
    <Stat
      key={stat.value}
      {...shared}
      stat={stat}
      count={count}
      className='flex w-full items-baseline gap-2 py-px pe-1 text-start text-xs'
    >
      <span className='w-6 shrink-0 text-end font-semibold tabular-nums'>
        {count}
      </span>
      {stat.key === 'effect' && (
        <ValueIcon
          kind='effect'
          value={stat.value}
          className='size-3.5 self-center'
        />
      )}
      <span
        className='truncate text-muted-foreground'
        title={facetText(stat.key, stat.value)}
      >
        {facetText(stat.key, stat.value)}
      </span>
    </Stat>
  )

  return (
    <div className='grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] gap-x-6 gap-y-5 border-b p-3 @xl:grid-cols-[auto_auto_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,1.4fr)]'>
      <Section
        className='col-span-3 @xl:col-span-1'
        title={
          <>
            กราฟคอสต์
            <span className='flex-1 text-center text-xs font-normal'>
              คอสต์เฉลี่ย{' '}
              <span className='font-semibold text-foreground'>
                {averageCost?.toFixed(1) ?? '–'}
              </span>
            </span>
          </>
        }
      >
        <div className='-mx-[3px] flex w-max'>
          {Array.from({ length: 11 }, (_, cost) => {
            const count = costs.get(String(cost)) ?? 0
            return (
              <Stat
                key={cost}
                {...shared}
                stat={{ key: 'cost', value: String(cost) }}
                count={count}
                className='flex w-5 flex-col items-center pt-0.5 text-[10px] leading-none tabular-nums'
              >
                <span className='mb-0.5 h-2.5 font-semibold'>
                  {count || ''}
                </span>
                <span className='flex h-14 w-3.5 items-end'>
                  <span
                    className='w-full rounded-t bg-primary/70'
                    style={{ height: `${(count / highestCost) * 100}%` }}
                  />
                </span>
                <span className='mt-1 w-full border-t pt-0.5 text-center font-medium text-muted-foreground'>
                  {facetText('cost', String(cost))}
                </span>
              </Stat>
            )
          })}
        </div>
      </Section>

      <Section title='สี'>
        <div className='-mx-[3px] flex gap-0.5'>
          {[...colors].map(([color, count]) => {
            const background = colorHex[color as CardColor]
            return (
              <Stat
                key={color}
                {...shared}
                stat={{ key: 'color', value: color }}
                count={count}
                className='flex w-5 flex-col items-center pt-0.5 text-[10px] leading-none'
              >
                <span className='mb-0.5 h-2.5 font-semibold tabular-nums'>
                  {count}
                </span>
                <span className='flex h-14 w-3.5 items-end'>
                  <span
                    className='w-full rounded-t ring-1 ring-border ring-inset'
                    style={{
                      background,
                      height: `${(count / highestColor) * 100}%`,
                    }}
                  />
                </span>
                <span className='mt-1 grid w-full place-items-center border-t pt-0.5'>
                  <span
                    className='size-2.5 rounded-full ring-1 ring-black/10'
                    style={{ background }}
                  />
                </span>
              </Stat>
            )
          })}
        </div>
      </Section>

      <Section title='ชนิด'>
        <div className='space-y-1'>
          {['Character', 'Event', 'Stage'].map((value) =>
            line({ key: 'type', value }, types.get(value) ?? 0)
          )}
        </div>
      </Section>

      <Section title='เคาน์เตอร์'>
        <div className='space-y-1'>
          {['1000', '2000', '0'].map((value) =>
            line({ key: 'counter', value }, counters.get(value) ?? 0)
          )}
          {line({ key: 'keyword', value: 'Trigger' }, triggers)}
        </div>
      </Section>

      <Section title='เผ่า' className='col-span-3 @xl:col-span-1'>
        <div className='max-h-20 space-y-0.5 overflow-y-auto pe-1'>
          {traits.map(([value, count]) => line({ key: 'trait', value }, count))}
        </div>
      </Section>

      {effects.length > 0 && (
        <Section title='เอฟเฟกต์ในเด็คนี้' className='col-span-full'>
          <div className='grid gap-x-4 gap-y-0.5 @sm:grid-cols-2 @xl:grid-cols-3 @3xl:grid-cols-4'>
            {effects.map(([value, count]) =>
              line({ key: 'effect', value }, count)
            )}
          </div>
        </Section>
      )}
    </div>
  )
}
