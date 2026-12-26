import { useState } from 'react'
import {
  type Node,
  type NodeProps,
  NodeToolbar,
  Position,
  useViewportStore,
} from '@xyflow/react'
import { Minus, Plus, RotateCw, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { DonCard } from '@/features/lethal/components/mat-art'
import {
  type ComboDon,
  DON_MAX,
  DON_POWER,
  donBox,
  donSpots,
  removeItems,
  updateItem,
} from '../data/combos'
import { useBoard } from './board-context'

export type DonNode = Node<{ item: ComboDon }, 'don'>

/** Half the width of the buttons, with some room at the side. */
const TOOLS_REACH = 112

const tool =
  'grid size-9 place-items-center rounded-lg outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 [&_svg]:size-4'

/** A number to type. While it is empty, the pile keeps its last number. */
function CountField({
  count,
  onCount,
}: {
  count: number
  onCount: (count: number) => void
}) {
  const [isEmpty, setEmpty] = useState(false)
  return (
    <input
      aria-label='จำนวนด้ง'
      inputMode='numeric'
      autoComplete='off'
      // Phones zoom in on a field with smaller letters.
      className='h-9 w-11 rounded-lg border border-input bg-background text-center text-base font-bold tabular-nums outline-none focus:border-primary'
      value={isEmpty ? '' : count}
      onFocus={(event) => event.target.select()}
      onBlur={() => setEmpty(false)}
      onChange={(event) => {
        const typed = Number(event.target.value.replace(/\D/g, ''))
        setEmpty(typed === 0)
        if (typed > 0) onCount(Math.min(typed, DON_MAX))
      }}
    />
  )
}

/** A pile of DON!!, with buttons for its number while it is selected. */
export function DonOnBoard({ data: { item }, selected }: NodeProps<DonNode>) {
  const { onChange, locked } = useBoard()
  const { id, count, rested, on } = item
  const { width, height } = donBox(item)
  // Keeps the buttons in sight for a pile at the side of the board.
  const align = useViewportStore(({ transform: [left, , zoom], ...board }) => {
    const middle = (item.x + width / 2) * zoom + left
    if (middle < TOOLS_REACH) return 'start'
    return middle > board.width - TOOLS_REACH ? 'end' : 'center'
  })
  const update = (part: Partial<Pick<ComboDon, 'count' | 'rested'>>) =>
    onChange((combo) => updateItem(combo, id, part))
  return (
    <div
      role='group'
      aria-label={`ด้ง${rested ? 'นอน' : ''} ${count} ใบ`}
      style={{ width, height }}
      className={cn(
        'relative rounded-md',
        selected && 'outline-2 outline-offset-4 outline-primary'
      )}
    >
      {donSpots({ ...item, x: 0, y: 0 }).map((spot) => (
        <div
          key={spot.x}
          className='absolute top-0 grid place-items-center'
          style={{ left: spot.x, width: spot.width, height: spot.height }}
        >
          <div
            className={cn('drop-shadow-sm', rested && 'rotate-90')}
            style={{
              width: Math.min(spot.width, spot.height),
              height: Math.max(spot.width, spot.height),
            }}
          >
            <DonCard />
          </div>
        </div>
      ))}
      <span className='pointer-events-none absolute bottom-0 left-1/2 flex -translate-x-1/2 translate-y-1/2 gap-1.5 rounded-full bg-primary px-2 py-0.5 text-xs font-bold whitespace-nowrap text-primary-foreground tabular-nums shadow'>
        <span>×{count}</span>
        {on && <span>+{count * DON_POWER}</span>}
      </span>
      {/* Not scaled with the board, so that a finger can always hit it. */}
      <NodeToolbar
        position={Position.Bottom}
        align={align}
        offset={18}
        className='nodrag nopan nowheel flex items-center gap-0.5 rounded-xl border bg-card p-1 text-foreground shadow-md'
      >
        <button
          type='button'
          aria-label='ลดด้ง'
          className={tool}
          disabled={count <= 1}
          onClick={() => update({ count: count - 1 })}
        >
          <Minus />
        </button>
        <CountField count={count} onCount={(next) => update({ count: next })} />
        <button
          type='button'
          aria-label='เพิ่มด้ง'
          className={tool}
          disabled={count >= DON_MAX}
          onClick={() => update({ count: count + 1 })}
        >
          <Plus />
        </button>
        <button
          type='button'
          aria-pressed={rested}
          aria-label='ด้งนอน'
          title={rested ? 'ตั้งด้งทั้งกอง' : 'นอนด้งทั้งกอง'}
          className={cn(tool, rested && 'bg-muted')}
          onClick={() => update({ rested: !rested })}
        >
          <RotateCw />
        </button>
        {!locked.has(id) && (
          <button
            type='button'
            aria-label='ลบกองด้ง'
            className={tool}
            onClick={() => onChange((combo) => removeItems(combo, [id]))}
          >
            <X />
          </button>
        )}
      </NodeToolbar>
    </div>
  )
}
