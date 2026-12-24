import { type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { CardFace } from '@/features/cards/components/card-face'
import { EffectText } from '@/features/cards/components/effect-view'
import { thaiName } from '@/features/cards/data/thai'
import { pill } from '@/features/decks/components/pill'
import {
  type Cards,
  hasKeyword,
  keywordLabel,
  powerOf,
} from '../data/card-rules'
import { pieceName, type Place } from '../data/game'
import {
  type Keyword,
  KEYWORDS,
  type Owner,
  ownerLabel,
  type Piece,
  type Zone,
  ZONES,
  zoneLabel,
} from '../data/puzzle'
import { Stepper } from './stepper'

/** The chosen card with its text, above what can be done with it. */
export function PieceInfo({
  place,
  cards,
  pile = [],
  onPiece,
  onClose,
  children,
}: {
  place: Place
  cards: Cards
  /** Every card of the place, for cards that lie under each other. */
  pile?: Piece[]
  onPiece: (id: string) => void
  onClose: () => void
  children?: ReactNode
}) {
  const { piece, owner, zone } = place
  const card = cards.get(piece.cardId)
  const name = pieceName(piece, cards)
  return (
    <section aria-label={`การ์ดที่เลือก ${name}`} className='space-y-3'>
      <div className='flex gap-3'>
        {card && (
          <div className='w-16 shrink-0 max-sm:hidden'>
            <CardFace card={card} />
          </div>
        )}
        <div className='min-w-0 grow'>
          <h3 className='font-semibold'>{name}</h3>
          <p className='text-sm text-muted-foreground'>
            {card && thaiName(card.name)}
          </p>
          <p className='text-xs text-muted-foreground'>
            {zoneLabel[zone]}
            {ownerLabel[owner]}
            {card?.counter ? ` · เคาน์เตอร์ +${card.counter}` : ''}
          </p>
        </div>
        <Button
          size='icon'
          variant='ghost'
          className='shrink-0'
          aria-label='ปิดการ์ดที่เลือก'
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      {pile.length > 1 && (
        <ul
          aria-label={`การ์ดใน${zoneLabel[zone]}${ownerLabel[owner]}`}
          className='flex gap-1.5 overflow-x-auto p-1'
        >
          {pile.map((item) => {
            const other = cards.get(item.cardId)
            return (
              <li key={item.id} className='w-11 shrink-0'>
                <button
                  type='button'
                  aria-label={`ดู ${pieceName(item, cards)}`}
                  aria-pressed={item.id === piece.id}
                  className='block w-full rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:ring-2 aria-pressed:ring-foreground'
                  onClick={() => onPiece(item.id)}
                >
                  {other ? (
                    <CardFace card={other} className='rounded-md' />
                  ) : (
                    <span className='grid aspect-[63/88] place-items-center rounded-md border border-dashed text-xs'>
                      ?
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {card && (
        <div className='max-h-40 overflow-y-auto text-sm leading-relaxed'>
          <EffectText effect={card.effect} />
        </div>
      )}
      {children}
    </section>
  )
}

/** Changes by hand: power, keywords, lying down, and where the card is. */
export function PieceTools({
  place: { piece, owner, zone },
  cards,
  onPower,
  onRested,
  onKeyword,
  onMove,
}: {
  place: Place
  cards: Cards
  onPower: (by: number) => void
  onRested: (rested: boolean) => void
  onKeyword: (keyword: Keyword, on: boolean) => void
  onMove: (owner: Owner, zone: Zone) => void
}) {
  const fights = zone === 'leader' || zone === 'characters'
  const card = cards.get(piece.cardId)
  const zones = ZONES.filter(
    (name) =>
      name !== 'leader' &&
      name !== zone &&
      (name !== 'characters' || !card || card.type === 'Character') &&
      (name !== 'stage' || card?.type === 'Stage')
  )
  return (
    <div className='space-y-3'>
      {fights && (
        <>
          <Stepper
            label='พลังเทิร์นนี้'
            value={powerOf(piece, cards, owner)}
            onStep={(by) => onPower(by * 1000)}
          />
          <div className='flex flex-wrap gap-1.5'>
            {KEYWORDS.map((keyword) => {
              const on = hasKeyword(piece, cards, keyword)
              return (
                <button
                  key={keyword}
                  type='button'
                  aria-pressed={on}
                  className={pill(on)}
                  onClick={() => onKeyword(keyword, !on)}
                >
                  {keywordLabel[keyword]}
                </button>
              )
            })}
          </div>
        </>
      )}
      <div className='flex flex-wrap gap-2'>
        {(fights || zone === 'stage') && (
          <Button
            size='sm'
            variant='outline'
            onClick={() => onRested(!piece.rested)}
          >
            {piece.rested ? 'ตั้งขึ้น' : 'จับนอน'}
          </Button>
        )}
        {zone !== 'leader' && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size='sm' variant='outline'>
                ย้ายไป
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              {zones.map((name) => (
                <DropdownMenuItem
                  key={name}
                  onSelect={() => onMove(owner, name)}
                >
                  {zoneLabel[name]}
                  {name === 'life' && ' (ใบบนสุด)'}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  )
}
