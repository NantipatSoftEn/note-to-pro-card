import { type ReactNode, useEffect, useRef } from 'react'
import { ArrowRight, Swords } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { DonCard } from '@/features/lethal/components/mat-art'
import { type Cards } from '@/features/lethal/data/card-rules'
import { actionText, cardName, type Played } from '../data/action-text'
import { type Action, ownerOf, type Replay } from '../data/replay'

const who = { me: 'เรา', foe: 'คู่แข่ง' }

/** What was done in a turn, with pictures of the cards that did it. */
export function TurnActions({
  replay,
  turn,
  played,
  cards,
  isCurrent,
  onStep,
}: {
  replay: Replay
  turn: number
  played: Played[]
  cards: Cards
  isCurrent: (step: number) => boolean
  onStep: (step: number) => void
}) {
  const list = useRef<HTMLOListElement>(null)
  const current = played.filter(({ step }) => isCurrent(step)).at(-1)?.step
  useEffect(() => {
    const area = list.current
    const row = area?.querySelector<HTMLElement>('[aria-current]')
    // Only the list scrolls, so that the board stays in its place.
    if (area && row)
      area.scrollTo({
        top: row.offsetTop - (area.clientHeight - row.offsetHeight) / 2,
      })
  }, [current])
  return (
    <section
      aria-label='การเล่นในเทิร์นนี้'
      // Beside the board it is as high as the board, whatever it holds.
      className='xl:relative'
    >
      <div className='flex max-h-96 flex-col rounded-xl border xl:absolute xl:inset-0 xl:max-h-none'>
        <h2 className='border-b px-3 py-2 text-sm font-semibold'>
          การเล่นในเทิร์น {turn}
        </h2>
        <ol ref={list} className='relative min-h-0 flex-1 overflow-y-auto p-1'>
          {played.map(({ action, step }) => {
            const owner = ownerOf(replay, action.player)
            return (
              <li key={step}>
                <button
                  type='button'
                  aria-current={isCurrent(step) ? 'step' : undefined}
                  className={cn(
                    'w-full space-y-1.5 rounded-lg px-2 py-1.5 text-start text-sm wrap-anywhere outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring',
                    isCurrent(step) && 'bg-accent font-medium'
                  )}
                  onClick={() => onStep(step)}
                >
                  <span className='block'>
                    <span className='font-semibold'>{who[owner]}:</span>{' '}
                    {actionText(action, cardName(cards))}
                  </span>
                  <ActionCards action={action} cards={cards} />
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

/** The cards of an action, and what they were aimed at. */
function ActionCards({ action, cards }: { action: Action; cards: Cards }) {
  const { type, battle, ko, target } = action
  const sources = battle ? (ko ?? []) : [...(action.cards ?? []), ...(ko ?? [])]
  const isGift = type === 'giveDon'
  if (sources.length === 0 && !(isGift && target)) return null
  const pictures = (codes: string[]): ReactNode =>
    codes.map((code, i) => <Picture key={i} code={code} cards={cards} />)
  const Sign = type === 'declareAttack' ? Swords : ArrowRight
  return (
    // The words above already name them.
    <span aria-hidden className='flex flex-wrap items-center gap-1'>
      {isGift ? <DonCard className='h-auto w-9' /> : pictures(sources)}
      {!battle && target && (
        <>
          <Sign className='size-4 shrink-0 text-muted-foreground' />
          {pictures([target])}
        </>
      )}
    </span>
  )
}

function Picture({ code, cards }: { code: string; cards: Cards }) {
  const card = cards.get(code)
  if (!card) return null
  return (
    <CardHover card={card}>
      <span className='block w-13 shrink-0'>
        <CardFace card={card} className='rounded-[4px]' />
      </span>
    </CardHover>
  )
}
