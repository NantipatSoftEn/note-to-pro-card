import { type CSSProperties, type ReactNode, useRef } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { type CardColor } from '@/features/cards/data/card'
import { type Cards, hasKeyword, powerOf } from '../data/card-rules'
import { findPiece, type Game, pieceName } from '../data/game'
import {
  type Owner,
  ownerLabel,
  type Piece,
  type Zone,
  ZONE_LIMIT,
  zoneLabel,
  dropName,
} from '../data/puzzle'
import { type DragActions, useDrag } from '../lib/use-drag'
import { BoardMotion, type Dropped, type Motion } from './board-motion'
import { DragLayer } from './drag-layer'
import { CardBack, DonCard } from './mat-art'

export type BoardProps = {
  sides: Pick<Game, Owner>
  cards: Cards
  selected?: string | null
  /** Ids of the pieces that a tap would attack. */
  targets?: string[]
  /** Ids of the pieces that are in a battle. */
  fighting?: string[]
  onPiece: (id: string) => void
  /** When given, empty places are buttons that add a card. */
  onSlot?: (owner: Owner, zone: Zone) => void
  /** What a tap on a side's cost area does, when it does something. */
  don?: Partial<Record<Owner, { active: boolean; onClick: () => void }>>
  /** What can be dragged. Places have the names that `dropName` gives. */
  drag?: DragActions
  /** When given, cards move and attacks show an arrow between two moments. */
  motion?: Motion
  /** Puts the opponent at the bottom. */
  flipped?: boolean
  /** The players' names, empty when unknown. */
  names?: Record<Owner, string>
  /** Said beside our name. */
  hint?: ReactNode
  /** Said under the opponent's name. */
  note?: ReactNode
  /** Lies over the middle of the table. */
  children?: ReactNode
}

/** The board as its parts see it, with what a drag now points at. */
type TableProps = BoardProps & {
  drops: string[]
  over: string | null
  /** Whether a dragged card has left its place. */
  dragging: boolean
}

const DROP = 'outline-3 outline-emerald-500'
const OVER = 'outline-6 outline-emerald-500 brightness-110'

/** Marks a place while something that fits it is dragged. */
const dropProps = (
  { drops, over }: Pick<TableProps, 'drops' | 'over'>,
  owner: Owner,
  zone: Zone | 'mat'
) => {
  const name = dropName(owner, zone)
  return {
    'data-drop': name,
    className: over === name ? OVER : drops.includes(name) ? DROP : undefined,
  }
}

/** The strong colours of the playmats, which differ from the card labels. */
const MAT_COLORS: Record<CardColor, string> = {
  Red: '#ef4444',
  Green: '#22c55e',
  Blue: '#3b82f6',
  Purple: '#a855f7',
  Black: '#57534e',
  Yellow: '#eab308',
}
const NO_COLOR = '#94a3b8'

const alpha = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`

/** The mat fades from the Leader's first colour to its last. */
function matStyle(colors: CardColor[], isTurn: boolean): CSSProperties {
  const first = colors[0] ? MAT_COLORS[colors[0]] : NO_COLOR
  const last = colors.length ? MAT_COLORS[colors[colors.length - 1]] : NO_COLOR
  const corner = (color: string, at: string) =>
    `radial-gradient(115% 90% at ${at}, ${alpha(color, 55)} 0%, ${alpha(color, 25)} 38%, transparent 75%)`
  return {
    background: [
      corner(first, '0% 0%'),
      corner(last, '100% 100%'),
      'linear-gradient(160deg, var(--mat-felt-1), var(--mat-felt-2))',
    ].join(', '),
    borderColor: isTurn ? first : alpha(first, 50),
    boxShadow: [
      isTurn
        ? `0 0 0 1px ${first}, 0 0 12px ${alpha(first, 45)}`
        : `0 0 0 1px ${alpha(last, 20)}`,
      'inset 0 2px 26px rgb(0 0 0 / 0.3)',
    ].join(', '),
  }
}

const FIELD: Zone[] = ['leader', 'characters', 'stage']
// Sizes follow the height of a card on the mat: --cf is 150 of the unit --u.
const SLOT = 'h-(--cf) aspect-[63/88] shrink-0'
const SMALL_TEXT = 'text-[max(9px,calc(11*var(--u)))] leading-none'
const ZONE_NAME = cn(SMALL_TEXT, 'font-semibold text-(--mat-text)')
const COUNT =
  'rounded-md bg-black/85 px-1.5 py-0.5 text-[max(10px,calc(14*var(--u)))] leading-none font-bold text-white tabular-nums'

/** A sunken place on the mat. */
function Well({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'relative flex shrink-0 items-center justify-center rounded-md border border-(--mat-line) bg-black/15 p-[calc(8*var(--u))] shadow-[inset_0_1px_8px_rgb(0_0_0/0.35)]',
        className
      )}
      {...props}
    />
  )
}

function EmptySlot({
  owner,
  zone,
  onSlot,
  className,
}: {
  owner: Owner
  zone: Zone
  onSlot: BoardProps['onSlot']
  className?: string
}) {
  const look = cn(
    'grid place-items-center overflow-hidden rounded-[6px] border border-dashed border-(--mat-text)/70 text-center',
    ZONE_NAME,
    className
  )
  if (!onSlot) return <div className={look}>{zoneLabel[zone]}</div>
  return (
    <button
      type='button'
      aria-label={`ใส่${zoneLabel[zone]}${ownerLabel[owner]}`}
      className={cn(
        look,
        'content-center gap-1 outline-none hover:border-solid hover:bg-white/30 focus-visible:ring-2 focus-visible:ring-ring'
      )}
      onClick={() => onSlot(owner, zone)}
    >
      <Plus className='size-[max(14px,calc(22*var(--u)))]' />
      <span className='max-@3xl/table:sr-only'>{zoneLabel[zone]}</span>
    </button>
  )
}

type PieceProps = Pick<
  BoardProps,
  'cards' | 'selected' | 'targets' | 'fighting' | 'onPiece'
> & {
  drops: string[]
  over: string | null
  dragging: boolean
  piece: Piece
  owner: Owner
  zone: Zone
  /** Lies on its side, as Life cards do. */
  sideways?: boolean
  className?: string
  style?: CSSProperties
}

function PieceButton({
  piece,
  owner,
  zone,
  cards,
  selected,
  targets,
  fighting,
  onPiece,
  drops,
  over,
  dragging,
  sideways = false,
  className,
  style,
}: PieceProps) {
  const card = cards.get(piece.cardId)
  const onField = FIELD.includes(zone)
  const rested = onField && piece.rested
  const showsPower = onField && zone !== 'stage'
  const power = powerOf(piece, cards, owner)
  // Nothing to compare with when the card is not in the catalog.
  const printed = card?.power ?? power
  const isTarget = targets?.includes(piece.id)
  const isSelected = selected === piece.id
  // The mouse is still on the target when its battle opens beside it.
  const isFighting = fighting?.includes(piece.id)
  const label = [
    pieceName(piece, cards),
    `${zoneLabel[zone]}${ownerLabel[owner]}`,
    showsPower && `พลัง ${power}`,
    rested && 'นอนอยู่',
    isTarget && 'เป็นเป้าได้',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <CardHover card={card} hidden={isSelected || isFighting || dragging}>
      <button
        type='button'
        data-piece={piece.id}
        aria-label={label}
        aria-pressed={isSelected}
        onClick={() => onPiece(piece.id)}
        style={style}
        className={cn(
          'relative grid scroll-mb-[52svh] place-items-center rounded-[6px] outline-offset-2 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-ring',
          className
        )}
      >
        <span
          className={cn(
            'relative block aspect-[63/88] overflow-hidden rounded-[6px] border border-black/40 shadow-md transition motion-reduce:transition-none',
            // Out of the flow, because it is taller than the place it lies in.
            sideways
              ? 'absolute top-1/2 left-1/2 h-(--cf) -translate-1/2 rotate-90'
              : 'h-full',
            rested && 'scale-90 rotate-90 brightness-75',
            isSelected && 'ring-3 ring-foreground',
            isFighting && 'ring-3 ring-amber-500',
            isTarget &&
              'animate-pulse ring-3 ring-red-600 motion-reduce:animate-none',
            !isTarget && drops.includes(piece.id) && DROP,
            over === piece.id && 'scale-105 animate-none brightness-110'
          )}
        >
          {card ? (
            <CardFace card={card} className='h-full rounded-none border-0' />
          ) : piece.cardId ? (
            <span className='grid h-full place-items-center bg-muted p-1 text-center text-[10px] wrap-anywhere text-muted-foreground'>
              {piece.cardId}
            </span>
          ) : (
            // Nobody knows this card, so it lies face down.
            <CardBack />
          )}
        </span>
        {showsPower && (
          <span
            className={cn(
              COUNT,
              'absolute bottom-0.5 z-10 px-1',
              power > printed && 'bg-green-700',
              power < printed && 'bg-red-700'
            )}
          >
            {power}
          </span>
        )}
        {piece.don > 0 && (
          <span className='absolute -top-1.5 -right-1.5 z-10 flex items-center rounded-full bg-white pe-1.5 text-[max(10px,calc(14*var(--u)))] leading-none font-bold text-black shadow ring-1 ring-amber-500'>
            <DonCard className='h-[max(14px,calc(24*var(--u)))] w-auto' />+
            {piece.don}
          </span>
        )}
        {onField && hasKeyword(piece, cards, 'blocker') && (
          <span
            className={cn(
              SMALL_TEXT,
              'absolute top-[18%] left-0 z-10 rounded-r bg-[#c2510a] px-1 py-0.5 font-bold text-white shadow'
            )}
          >
            Blocker
          </span>
        )}
      </button>
    </CardHover>
  )
}

/** DON!! cards of a side: the active ones stand, the rested ones lie. */
function CostArea({
  sides,
  owner,
  don,
}: Pick<BoardProps, 'sides' | 'don'> & { owner: Owner }) {
  const side = sides[owner]
  const action = don?.[owner]
  const label = `DON!! ${ownerLabel[owner]} พร้อมใช้ ${side.don} นอน ${side.restedDon}`
  const content = (
    <>
      <span
        data-spot={`${owner}-cost`}
        className='flex h-[calc(84*var(--u))] max-w-full min-w-0 justify-center'
      >
        {Array.from({ length: side.don + side.restedDon }, (_, i) => (
          <span
            key={i}
            // Shrinks when there are many, so that the cards overlap.
            className='min-w-0 shrink basis-[calc(66*var(--u))] last:shrink-0'
          >
            <DonCard
              className={cn(
                'w-[calc(60*var(--u))] shadow-sm transition-transform motion-reduce:transition-none',
                i >= side.don && 'rotate-90 brightness-50 grayscale'
              )}
            />
          </span>
        ))}
      </span>
      <span className='absolute bottom-1 left-1.5 z-10 flex items-center gap-1 rounded-full bg-background/90 px-2 py-1 text-[max(10px,calc(13*var(--u)))] leading-none font-bold tabular-nums shadow'>
        <DonCard className='h-3.5 w-auto' />
        {side.don}
        <DonCard className='ms-1 h-3.5 w-auto rotate-90 opacity-50 grayscale' />
        {side.restedDon}
      </span>
    </>
  )
  // The cards stay clear of the count at the left.
  const inner = 'ps-[max(68px,calc(96*var(--u)))]'
  const look = 'h-full min-w-0 flex-1'
  if (!action)
    return (
      <Well role='img' aria-label={label} className={cn(look, inner)}>
        {content}
      </Well>
    )
  return (
    <Well
      className={cn(look, 'p-0', action.active && 'ring-3 ring-foreground')}
    >
      <button
        type='button'
        data-piece={`don-${owner}`}
        aria-label={label}
        aria-pressed={action.active}
        className={cn(
          'relative flex h-full w-full min-w-0 scroll-mb-[52svh] items-center justify-center rounded-md p-[calc(8*var(--u))] outline-none hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-ring',
          inner
        )}
        onClick={action.onClick}
      >
        {content}
      </button>
    </Well>
  )
}

/** Room for the strips of the Life cards below the top one, in units. */
const LIFE_ROOM = 122

function Mat({ owner, ...board }: TableProps & { owner: Owner }) {
  const { sides, cards, onSlot } = board
  const side = sides[owner]
  const isTop = owner === (board.flipped ? 'me' : 'foe')
  const leader = side.leader[0]
  const piece = (item: Piece, zone: Zone, className = SLOT) => (
    <PieceButton
      key={item.id}
      {...board}
      piece={item}
      owner={owner}
      zone={zone}
      className={className}
    />
  )
  const single = (zone: 'leader' | 'stage') => (
    <Well
      role='group'
      aria-label={zoneLabel[zone] + ownerLabel[owner]}
      {...dropProps(board, owner, zone)}
    >
      {side[zone][0] ? (
        piece(side[zone][0], zone)
      ) : (
        <EmptySlot owner={owner} zone={zone} onSlot={onSlot} className={SLOT} />
      )}
    </Well>
  )
  const small = 'h-[calc(var(--cf)*0.62)] aspect-[63/88]'
  const topTrash = side.trash[side.trash.length - 1]
  const trash = (
    <Well
      role='group'
      aria-label={`แทรช${ownerLabel[owner]}`}
      {...dropProps(board, owner, 'trash')}
    >
      {topTrash ? (
        <>
          {piece(topTrash, 'trash', small)}
          <span
            className={cn(
              COUNT,
              'pointer-events-none absolute right-1 bottom-1'
            )}
          >
            {side.trash.length}
          </span>
          {onSlot && <AddMore owner={owner} zone='trash' onSlot={onSlot} />}
        </>
      ) : (
        <EmptySlot
          owner={owner}
          zone='trash'
          onSlot={onSlot}
          className={small}
        />
      )}
    </Well>
  )
  const empty = ZONE_LIMIT.characters - side.characters.length
  const charactersDrop = dropProps(board, owner, 'characters')
  const lifeDrop = dropProps(board, owner, 'life')
  const matDrop = dropProps(board, owner, 'mat')
  const characters = (
    <Well
      role='group'
      aria-label={`ตัวละคร${ownerLabel[owner]}`}
      data-drop={charactersDrop['data-drop']}
      className={cn(
        charactersDrop.className,
        'w-full gap-[calc(19*var(--u))] px-[calc(12*var(--u))]',
        isTop && 'flex-row-reverse'
      )}
    >
      {side.characters.map((item) => piece(item, 'characters'))}
      {Array.from({ length: Math.max(empty, 0) }, (_, i) => (
        <EmptySlot
          key={i}
          owner={owner}
          zone='characters'
          onSlot={onSlot}
          className={SLOT}
        />
      ))}
    </Well>
  )
  const deck = (
    <Well aria-hidden>
      <div data-spot={`${owner}-deck`} className={cn('relative', SLOT)}>
        {[6, 4, 2].map((offset) => (
          <div
            key={offset}
            className='absolute inset-0 rounded-[6px] border border-black/55 bg-neutral-800'
            style={{
              transform: `translate(calc(${offset / 2.6} * var(--u)), calc(${offset} * var(--u)))`,
            }}
          />
        ))}
        <CardBack className='relative rounded-[6px] shadow-md' />
      </div>
    </Well>
  )
  const costRow = (
    <div className='flex items-stretch gap-[calc(8*var(--u))]'>
      {isTop && trash}
      <CostArea {...board} owner={owner} />
      {!isTop && trash}
    </div>
  )
  const middleRow = (
    <div
      className={cn(
        'flex items-center gap-[calc(8*var(--u))]',
        isTop ? 'ps-[8%]' : 'flex-row-reverse pe-[8%]'
      )}
    >
      {deck}
      {single('stage')}
      <div className='w-[6%]' />
      {single('leader')}
    </div>
  )
  const donDeck = (
    <Well
      aria-hidden
      data-spot={`${owner}-don-deck`}
      className='p-[calc(6*var(--u))]'
    >
      <DonCard className='h-[calc(var(--cf)*0.84)] w-auto rounded-[6px] shadow-md' />
    </Well>
  )
  const strip = Math.min(30, LIFE_ROOM / Math.max(side.life.length - 1, 1))
  const life = (
    <div
      role='group'
      aria-label={`ไลฟ์${ownerLabel[owner]}`}
      data-drop={lifeDrop['data-drop']}
      className={cn(
        'flex w-full flex-col items-center gap-[calc(6*var(--u))] rounded-md border border-rose-500/40 bg-rose-500/15 py-[calc(8*var(--u))]',
        lifeDrop.className
      )}
    >
      {onSlot ? (
        <button
          type='button'
          aria-label={`ใส่ไลฟ์${ownerLabel[owner]}`}
          className={cn(
            ZONE_NAME,
            'flex min-h-6 items-center gap-1 rounded bg-white/40 px-2 font-bold text-(--mat-life) outline-none hover:bg-white/70 focus-visible:ring-2 focus-visible:ring-ring dark:bg-black/30'
          )}
          onClick={() => onSlot(owner, 'life')}
        >
          <Plus className='size-3' /> ไลฟ์ · {side.life.length}
        </button>
      ) : (
        <span className={cn(ZONE_NAME, 'font-bold text-(--mat-life)')}>
          ไลฟ์ · {side.life.length}
        </span>
      )}
      <div className='flex min-h-[calc(var(--cf)*0.716)] flex-col items-center'>
        {side.life.map((item, i) => (
          <PieceButton
            key={item.id}
            {...board}
            piece={item}
            owner={owner}
            zone='life'
            sideways
            className='h-[calc(var(--cf)*0.716)] w-(--cf)'
            // The top card lies over the others.
            style={{
              zIndex: side.life.length - i,
              marginTop:
                i === 0 ? 0 : `calc(${strip} * var(--u) - var(--cf) * 0.716)`,
            }}
          />
        ))}
      </div>
    </div>
  )
  const edge = (
    <div className='flex w-[calc(180*var(--u))] shrink-0 flex-col items-center justify-between gap-[calc(6*var(--u))]'>
      {isTop ? donDeck : life}
      {isTop ? life : donDeck}
    </div>
  )
  return (
    <section
      aria-label={ownerLabel[owner]}
      data-drop={matDrop['data-drop']}
      className={cn(
        'flex w-[calc(948*var(--u))] gap-[calc(8*var(--u))] rounded-xl border p-[calc(4*var(--u))]',
        matDrop.className
      )}
      style={matStyle(
        cards.get(leader?.cardId ?? '')?.colors ?? [],
        owner === 'me'
      )}
    >
      {!isTop && edge}
      <div className='flex min-w-0 flex-1 flex-col justify-between gap-[calc(4*var(--u))]'>
        {isTop ? costRow : characters}
        {middleRow}
        {isTop ? characters : costRow}
      </div>
      {isTop && edge}
    </section>
  )
}

function AddMore({
  owner,
  zone,
  onSlot,
}: {
  owner: Owner
  zone: Zone
  onSlot: NonNullable<BoardProps['onSlot']>
}) {
  return (
    <button
      type='button'
      aria-label={`ใส่${zoneLabel[zone]}${ownerLabel[owner]}`}
      className='absolute top-0.5 left-0.5 z-20 grid size-6 place-items-center rounded-full bg-background shadow outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring'
      onClick={() => onSlot(owner, zone)}
    >
      <Plus className='size-3.5' />
    </button>
  )
}

const HAND_ROW = 6

/** A hand beside its mat, in rows of cards that overlap. */
function Hand({ owner, ...board }: TableProps & { owner: Owner }) {
  const { hand } = board.sides[owner]
  const drop = dropProps(board, owner, 'hand')
  const rows = Array.from(
    { length: Math.ceil(hand.length / HAND_ROW) },
    (_, i) => hand.slice(i * HAND_ROW, (i + 1) * HAND_ROW)
  )
  return (
    <section
      aria-label={`มือ${ownerLabel[owner]}`}
      data-drop={drop['data-drop']}
      className={cn(
        'flex w-full flex-col items-center gap-1.5 rounded-lg',
        // Leaves room to drop a card on an empty hand.
        board.onSlot && 'min-h-[calc(var(--cf)*0.7)]',
        drop.className
      )}
    >
      <div className='flex items-center gap-1.5'>
        <span className={COUNT}>มือ {hand.length}</span>
        {board.onSlot && (
          <button
            type='button'
            aria-label={`ใส่มือ${ownerLabel[owner]}`}
            className='flex h-7 items-center gap-1 rounded-md border px-2 text-xs outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring'
            onClick={() => board.onSlot?.(owner, 'hand')}
          >
            <Plus className='size-3' /> ใส่การ์ด
          </button>
        )}
      </div>
      {rows.map((row, i) => (
        <div key={i} className='flex w-full justify-center px-1'>
          {row.map((piece, j) => (
            <div
              key={piece.id}
              className={cn(
                'min-w-0 basis-[calc(112*var(--u))] hover:z-10',
                j === row.length - 1 ? 'shrink-0' : 'shrink'
              )}
            >
              <PieceButton
                {...board}
                piece={piece}
                owner={owner}
                zone='hand'
                className={cn(
                  SLOT,
                  'transition-transform hover:-translate-y-1.5 motion-reduce:transition-none',
                  board.selected === piece.id && 'z-10 -translate-y-1.5'
                )}
              />
            </div>
          ))}
        </div>
      ))}
    </section>
  )
}

function NameTag({
  owner,
  name,
  children,
}: {
  owner: Owner
  name?: string
  children?: ReactNode
}) {
  return (
    <div className='flex w-fit max-w-full flex-wrap items-center gap-1.5 rounded-lg bg-black/75 px-2.5 py-1 text-xs font-bold text-white shadow'>
      <h2>{ownerLabel[owner]}</h2>
      {name && <span className='font-normal wrap-anywhere'>{name}</span>}
      {children}
    </div>
  )
}

const NO_DROPS: string[] = []

/** The table: two playmats, the opponent's on top, with the hands beside. */
export function Board(board: BoardProps) {
  const { sides, cards, names, hint, note, onSlot, motion, flipped, children } =
    board
  const [top, bottom]: Owner[] = flipped ? ['me', 'foe'] : ['foe', 'me']
  const said = { me: hint, foe: undefined }
  const dropped = useRef<Dropped | null>(null)
  const { drag, rootProps } = useDrag(
    board.drag && {
      ...board.drag,
      onDrop: (source, drop, at) => {
        dropped.current = { source, at }
        board.drag?.onDrop(source, drop, at)
      },
    }
  )
  const dragged = drag ? findPiece(sides, drag.source) : undefined
  // In play, a card on the field stays there and points at its target.
  const isAttack =
    !onSlot && dragged !== undefined && FIELD.includes(dragged.zone)
  const props: TableProps = {
    ...board,
    drops: drag?.drops ?? NO_DROPS,
    over: drag?.over ?? null,
    dragging: drag?.moved ?? false,
    ...(drag && isAttack && { targets: drag.drops }),
  }
  return (
    <div
      {...rootProps}
      className={cn(
        '@container/table select-none [-webkit-touch-callout:none]',
        drag && 'cursor-grabbing'
      )}
    >
      <div className='relative grid justify-center justify-items-center gap-x-[calc(12*var(--u))] gap-y-2 [--cf:15.7cqw] [--u:calc(var(--cf)/150)] @3xl/table:grid-cols-[calc(var(--board-hands,345)*var(--u))_auto_calc(var(--board-hands,345)*var(--u))] @3xl/table:[--cf:min(var(--board-card,8.9cqw),calc((100svh-var(--board-room,6rem))/6.35))]'>
        <div className='flex max-w-full flex-wrap items-center gap-2 justify-self-start @3xl/table:flex-col @3xl/table:items-end @3xl/table:justify-self-end @3xl/table:text-end'>
          <NameTag owner={top} name={names?.[top]}>
            {said[top]}
          </NameTag>
          {note}
        </div>
        <div className='w-full @3xl/table:col-start-3 @3xl/table:row-start-1'>
          <Hand {...props} owner={top} />
        </div>
        <div className='@3xl/table:col-start-2 @3xl/table:row-start-1'>
          <Mat {...props} owner={top} />
        </div>
        <div className='@3xl/table:col-start-2'>
          <Mat {...props} owner={bottom} />
        </div>
        <div className='flex w-full flex-col justify-between gap-2 @3xl/table:col-start-1 @3xl/table:row-start-2 @3xl/table:items-end'>
          <NameTag owner={bottom} name={names?.[bottom]}>
            {said[bottom]}
          </NameTag>
          <Hand {...props} owner={bottom} />
        </div>
        {children}
        {motion && (
          <BoardMotion
            // Cards on their way would go to the wrong side.
            key={String(flipped)}
            {...motion}
            sides={sides}
            fighting={board.fighting}
            dropped={dropped}
          />
        )}
      </div>
      {drag && (
        <DragLayer
          drag={drag}
          isAttack={isAttack}
          card={dragged && cards.get(dragged.piece.cardId)}
        />
      )}
    </div>
  )
}
