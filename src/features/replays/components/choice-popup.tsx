import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { CardBack } from '@/features/lethal/components/mat-art'
import { type Cards } from '@/features/lethal/data/card-rules'
import { type Owner } from '@/features/lethal/data/puzzle'
import { cardName, zoneName } from '../data/action-text'
import { choiceOf } from '../data/choice'
import { type Action, ownerOf, type Replay } from '../data/replay'

const who: Record<Owner, string> = { me: 'เรา', foe: 'คู่แข่ง' }

const verbOf = (type: string) =>
  type === 'resolveDiscard'
    ? 'ทิ้งการ์ด'
    : type === 'resolveActivationCost' || type === 'activateAbility'
      ? 'จ่ายค่าใช้ความสามารถ'
      : type === 'resolveHandPlay'
        ? 'ลงการ์ด'
        : 'เลือกการ์ด'

/** The cards that a player just picked from, over the middle of the board. */
export function ChoicePopup({
  replay,
  actions,
  turn,
  turnOwner,
  cards,
  showsHidden,
}: {
  replay: Replay
  /** What was done right before this moment. */
  actions: Action[]
  turn: number
  turnOwner: Owner
  cards: Cards
  showsHidden: boolean
}) {
  const [isClosed, setClosed] = useState(false)
  const choices = actions.flatMap((action) => {
    const choice = choiceOf(action)
    return choice ? [{ action, choice }] : []
  })
  if (isClosed || choices.length === 0) return null
  return (
    <section
      aria-label='การ์ดที่เลือก'
      className='absolute top-1/2 left-1/2 z-30 flex max-h-[85%] w-max max-w-[min(38rem,96%)] min-w-64 -translate-1/2 animate-in flex-col rounded-2xl border bg-popover/95 text-popover-foreground shadow-2xl backdrop-blur zoom-in-95 fade-in motion-reduce:animate-none'
    >
      <div className='flex items-center gap-2 border-b px-3 py-2'>
        <span
          className={cn(
            'rounded-full px-2.5 py-0.5 text-xs font-bold',
            turnOwner === 'me'
              ? 'bg-foreground text-background'
              : 'border border-foreground'
          )}
        >
          เทิร์นของ{who[turnOwner]}
        </span>
        <span className='flex-1 text-xs text-muted-foreground'>
          เทิร์น {turn}
        </span>
        <Button
          size='icon'
          variant='ghost'
          className='size-7'
          aria-label='ปิดการ์ดที่เลือก'
          onClick={() => setClosed(true)}
        >
          <X />
        </Button>
      </div>
      <div className='space-y-4 overflow-y-auto p-3'>
        {choices.map(({ action, choice }, i) => {
          const { from, picked, source } = choice
          const owner = ownerOf(replay, action.player)
          // The trash lies open. The rest only its owner may see.
          const isSecret = !showsHidden && owner === 'foe' && from !== 'trash'
          return (
            <div key={i} className='space-y-2'>
              <p className='text-center text-sm wrap-anywhere'>
                <span className='font-semibold'>
                  {who[owner]}
                  {verbOf(action.type)}
                  {from && `จาก${zoneName[from]}`}
                </span>{' '}
                {picked.length > 0 ? `${picked.length} ใบ` : '(ไม่เลือก)'}
                {source && (
                  <span className='block text-xs text-muted-foreground'>
                    เอฟเฟกต์ของ {cardName(cards)(source)}
                  </span>
                )}
              </p>
              <ul className='flex flex-wrap justify-center gap-2'>
                {choice.cards.map((code, place) => (
                  <Option
                    key={place}
                    code={code}
                    cards={cards}
                    isPicked={picked.includes(place)}
                    isSecret={isSecret}
                  />
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Option({
  code,
  cards,
  isPicked,
  isSecret,
}: {
  code: string
  cards: Cards
  isPicked: boolean
  isSecret: boolean
}) {
  const card = isSecret && !isPicked ? undefined : cards.get(code)
  const face = (
    <span
      className={cn(
        'relative block aspect-[63/88] w-16 overflow-hidden rounded-md sm:w-20',
        isPicked ? 'ring-3 ring-green-600' : 'opacity-50'
      )}
    >
      {card ? (
        <CardFace card={card} className='h-full rounded-none border-0' />
      ) : isSecret && !isPicked ? (
        <CardBack />
      ) : (
        <span className='grid h-full place-items-center bg-muted p-1 text-center text-[10px] wrap-anywhere'>
          {cardName(cards)(code)}
        </span>
      )}
      {isPicked && (
        <span className='absolute right-0.5 bottom-0.5 rounded-full bg-green-600 p-0.5 text-white'>
          <Check className='size-3.5' />
        </span>
      )}
    </span>
  )
  return (
    <li>
      {card ? <CardHover card={card}>{face}</CardHover> : face}
      <span className='sr-only'>
        {isSecret && !isPicked ? 'การ์ดคว่ำ' : cardName(cards)(code)}
        {isPicked && ' ถูกเลือก'}
      </span>
    </li>
  )
}
