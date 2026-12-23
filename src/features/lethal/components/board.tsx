import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { type Cards, hasKeyword, powerOf } from '../data/card-rules'
import { type Game, pieceName } from '../data/game'
import {
  type Owner,
  ownerLabel,
  type Piece,
  type Zone,
  ZONE_LIMIT,
  zoneLabel,
} from '../data/puzzle'

const FIELD: Zone[] = ['leader', 'characters', 'stage']

function PieceButton({
  piece,
  owner,
  zone,
  cards,
  selected,
  target,
  fighting,
  onClick,
}: {
  piece: Piece
  owner: Owner
  zone: Zone
  cards: Cards
  selected: boolean
  target: boolean
  fighting: boolean
  onClick: () => void
}) {
  const card = cards.get(piece.cardId)
  const onField = FIELD.includes(zone)
  const rested = onField && piece.rested
  const showsPower = onField && zone !== 'stage'
  const label = [
    pieceName(piece, cards),
    `${zoneLabel[zone]}${ownerLabel[owner]}`,
    showsPower && `พลัง ${powerOf(piece, cards, owner)}`,
    rested && 'นอนอยู่',
    target && 'เป็นเป้าได้',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <CardHover card={card}>
      <button
        type='button'
        aria-label={label}
        aria-pressed={selected}
        onClick={onClick}
        className={cn(
          'relative grid h-20 shrink-0 place-items-center rounded-md outline-offset-2 focus-visible:outline-2 focus-visible:outline-ring sm:h-28',
          rested ? 'w-20 sm:w-28' : 'aspect-[63/88]'
        )}
      >
        <span
          className={cn(
            'block aspect-[63/88] h-full overflow-hidden rounded-md transition-transform motion-reduce:transition-none',
            rested && 'rotate-90 opacity-70',
            selected && 'ring-3 ring-foreground',
            fighting && 'ring-3 ring-amber-500',
            target &&
              'animate-pulse ring-3 ring-red-600 motion-reduce:animate-none'
          )}
        >
          {card ? (
            <CardFace card={card} className='rounded-md' />
          ) : (
            <span className='grid h-full place-items-center rounded-md border border-dashed bg-muted p-1 text-center text-[10px] wrap-anywhere text-muted-foreground'>
              {piece.cardId || '?'}
            </span>
          )}
        </span>
        {showsPower && (
          <span className='absolute bottom-0.5 rounded bg-black/85 px-1 text-[11px] leading-4 font-bold text-white tabular-nums'>
            {powerOf(piece, cards, owner)}
          </span>
        )}
        {piece.don > 0 && (
          <span className='absolute -top-1 -right-1 rounded-full bg-red-700 px-1.5 text-[11px] leading-5 font-bold text-white'>
            +{piece.don}
          </span>
        )}
        {onField && hasKeyword(piece, cards, 'blocker') && (
          <span className='absolute top-0.5 left-0.5 rounded bg-[#c2510a] px-1 text-[10px] leading-4 font-semibold text-white'>
            Blocker
          </span>
        )}
      </button>
    </CardHover>
  )
}

export type BoardProps = {
  sides: Pick<Game, Owner>
  cards: Cards
  selected?: string | null
  /** Ids of the pieces that a tap would attack. */
  targets?: string[]
  /** Ids of the pieces that are in a battle. */
  fighting?: string[]
  onPiece: (id: string) => void
  /** When given, the names of the zones are buttons. */
  onZone?: (owner: Owner, zone: Zone) => void
  activeZone?: { owner: Owner; zone: Zone }
  /** The DON!! cards of each side. */
  renderDon: (owner: Owner) => ReactNode
}

/** Both sides of the table, the opponent on top. */
export function Board(props: BoardProps) {
  const zone = (owner: Owner, name: Zone, className?: string) => (
    <ZoneRow {...props} owner={owner} zone={name} className={className} />
  )
  const field = (owner: Owner) => (
    <div className='flex flex-wrap gap-2'>
      {zone(owner, 'leader')}
      {zone(owner, 'characters', 'grow')}
      {zone(owner, 'stage')}
    </div>
  )
  const reserve = (owner: Owner) => (
    <div className='flex flex-wrap gap-2'>
      {zone(owner, 'life')}
      {zone(owner, 'hand', 'grow')}
      {zone(owner, 'trash')}
    </div>
  )
  return (
    <div className='space-y-3'>
      <section aria-label={ownerLabel.foe} className='space-y-2'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <h2 className='font-semibold'>{ownerLabel.foe}</h2>
          {props.renderDon('foe')}
        </div>
        {reserve('foe')}
        {field('foe')}
      </section>
      <hr className='border-t-2 border-dashed' />
      <section aria-label={ownerLabel.me} className='space-y-2'>
        {field('me')}
        {reserve('me')}
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <h2 className='font-semibold'>{ownerLabel.me}</h2>
          {props.renderDon('me')}
        </div>
      </section>
    </div>
  )
}

function ZoneRow({
  sides,
  cards,
  selected,
  targets = [],
  fighting = [],
  onPiece,
  onZone,
  activeZone,
  owner,
  zone,
  className,
}: BoardProps & { owner: Owner; zone: Zone; className?: string }) {
  const pieces = sides[owner][zone]
  const active = activeZone?.owner === owner && activeZone.zone === zone
  const name = `${zoneLabel[zone]} ${pieces.length}${
    zone === 'characters' ? `/${ZONE_LIMIT[zone]}` : ''
  }`
  // While playing, the trash and an empty stage only take up room.
  if (!onZone && pieces.length === 0 && (zone === 'stage' || zone === 'trash'))
    return null
  const isTrash = zone === 'trash'
  return (
    <div
      className={cn(
        'min-w-0 rounded-lg border bg-muted/40 p-1.5',
        active && 'border-foreground ring-1 ring-foreground',
        className
      )}
    >
      {onZone ? (
        <button
          type='button'
          aria-pressed={active}
          aria-label={`เลือกช่อง${zoneLabel[zone]}${ownerLabel[owner]}`}
          className='mb-1 flex min-h-8 w-full items-center rounded px-1 text-start text-xs font-medium hover:bg-accent'
          onClick={() => onZone(owner, zone)}
        >
          + {name}
        </button>
      ) : (
        <p className='mb-1 px-1 text-xs text-muted-foreground'>{name}</p>
      )}
      <div
        className={cn(
          'flex min-h-20 flex-wrap gap-1.5 sm:min-h-28',
          isTrash && 'max-w-48 flex-nowrap overflow-x-auto'
        )}
      >
        {pieces.map((piece) => (
          <PieceButton
            key={piece.id}
            piece={piece}
            owner={owner}
            zone={zone}
            cards={cards}
            selected={selected === piece.id}
            target={targets.includes(piece.id)}
            fighting={fighting.includes(piece.id)}
            onClick={() => onPiece(piece.id)}
          />
        ))}
      </div>
    </div>
  )
}
