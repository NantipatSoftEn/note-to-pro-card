import { CardFace } from '@/features/cards/components/card-face'
import { type Card } from '@/features/cards/data/card'
import {
  boardColor,
  type Box,
  cardBox,
  type Combo,
  donBox,
  donSpots,
  linkEnds,
  noteBox,
} from '@/features/decks/data/combos'
import { DonFace } from '@/features/lethal/components/mat-art'

/** Width by height. */
const RATIO = 16 / 10
const MARGIN = 30

/** The part of the board to show: all of it, widened to the picture's shape. */
function viewOf(boxes: Box[]): Box {
  const left = Math.min(...boxes.map((box) => box.x)) - MARGIN
  const top = Math.min(...boxes.map((box) => box.y)) - MARGIN
  const right = Math.max(...boxes.map((box) => box.x + box.width)) + MARGIN
  const bottom = Math.max(...boxes.map((box) => box.y + box.height)) + MARGIN
  // A board with one card does not fill the picture with it.
  const width = Math.max(right - left, (bottom - top) * RATIO, 480)
  const height = width / RATIO
  return {
    x: (left + right - width) / 2,
    y: (top + bottom - height) / 2,
    width,
    height,
  }
}

/** A small picture of a board, without its texts. */
export function BoardThumb({
  combo,
  byId,
}: {
  combo: Combo
  byId: Map<string, Card>
}) {
  const cards = new Map(combo.cards.map((card) => [card.id, cardBox(card)]))
  const frames = [...(combo.frames ?? [])].sort(
    (a, b) => b.width * b.height - a.width * a.height
  )
  const dons = combo.dons ?? []
  const boxes = [
    ...cards.values(),
    ...combo.notes.map(noteBox),
    ...frames,
    ...dons.map(donBox),
  ]
  if (boxes.length === 0)
    return (
      <div className='grid aspect-[16/10] place-items-center rounded-md bg-muted text-sm text-muted-foreground'>
        บอร์ดยังว่าง
      </div>
    )
  const view = viewOf(boxes)
  const viewBox = `${view.x} ${view.y} ${view.width} ${view.height}`
  const percent = (part: number, whole: number) => `${(part / whole) * 100}%`
  return (
    <div
      aria-hidden
      className='pointer-events-none relative aspect-[16/10] overflow-hidden rounded-md bg-muted'
    >
      <svg viewBox={viewBox} className='absolute inset-0 size-full'>
        {frames.map(({ id, color, x, y, width, height }) => (
          <rect
            key={id}
            {...{ x, y, width, height }}
            rx={12}
            fill={boardColor(color).line}
            fillOpacity={0.14}
            stroke={boardColor(color).line}
            strokeWidth={4}
          />
        ))}
      </svg>
      {combo.cards.map((item) => {
        const box = cardBox(item)
        const card = byId.get(item.cardId)
        return (
          <div
            key={item.id}
            className='absolute overflow-hidden rounded-[3px] bg-card'
            style={{
              left: percent(box.x - view.x, view.width),
              top: percent(box.y - view.y, view.height),
              width: percent(box.width, view.width),
              height: percent(box.height, view.height),
              boxShadow: item.foe
                ? '0 0 0 2px #dc2626'
                : item.key
                  ? '0 0 0 2px #f59e0b'
                  : undefined,
            }}
          >
            {card && (
              <CardFace
                card={card}
                className='aspect-auto h-full rounded-none border-0'
              />
            )}
          </div>
        )
      })}
      <svg viewBox={viewBox} className='absolute inset-0 size-full'>
        {combo.links.map(({ id, from, to }) => {
          const [a, b] = [cards.get(from), cards.get(to)]
          if (!a || !b) return null
          const [start, end] = linkEnds(a, b)
          return (
            <line
              key={id}
              x1={start.x}
              y1={start.y}
              x2={end.x}
              y2={end.y}
              className='stroke-foreground'
              strokeWidth={5}
            />
          )
        })}
        {dons.map((don) => (
          <g key={don.id}>
            {donSpots(don).map(({ x, y, width, height }) => (
              <g
                key={x}
                transform={
                  don.rested
                    ? `translate(${x + width} ${y}) rotate(90)`
                    : `translate(${x} ${y})`
                }
              >
                <DonFace
                  width={Math.min(width, height)}
                  height={Math.max(width, height)}
                />
              </g>
            ))}
          </g>
        ))}
        {combo.notes.map((note) => (
          <rect
            key={note.id}
            {...noteBox(note)}
            rx={8}
            fill={boardColor(note.color).paper}
            stroke={boardColor(note.color).line}
            strokeWidth={2}
          />
        ))}
      </svg>
    </div>
  )
}
