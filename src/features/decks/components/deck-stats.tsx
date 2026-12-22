import { type Deck } from '@/stores/collection-store'
import { type Card } from '@/features/cards/data/card'
import { costCurve, deckStats } from '../data/rules'
import { CostCurve } from './cost-curve'

export function DeckStatsView({
  deck,
  byId,
}: {
  deck: Pick<Deck, 'cards'>
  byId: Map<string, Card>
}) {
  const stats = deckStats(deck, byId)
  const items = [
    ['ตัวละคร', stats.characters],
    ['อีเวนต์', stats.events],
    ['สเตจ', stats.stages],
    ['เคาน์เตอร์ +2000', stats.counter2000],
    ['เคาน์เตอร์ +1000', stats.counter1000],
    ['มีทริกเกอร์', stats.triggers],
    ['คอสต์เฉลี่ย', stats.averageCost?.toFixed(1) ?? '–'],
  ] as const
  return (
    <section className='space-y-4'>
      <CostCurve curve={costCurve(deck, byId)} />
      <dl className='grid grid-cols-2 gap-x-6 gap-y-1 text-sm'>
        {items.map(([label, value]) => (
          <div key={label} className='flex justify-between border-b py-1'>
            <dt className='text-muted-foreground'>{label}</dt>
            <dd className='font-semibold tabular-nums'>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
