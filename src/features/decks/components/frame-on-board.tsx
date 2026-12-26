import { type Node, type NodeProps, NodeResizer } from '@xyflow/react'
import { Lock, LockOpen, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  boardColor,
  type ComboFrame,
  FRAME_MIN,
  removeItems,
  updateItem,
} from '../data/combos'
import { onHover, paperButton, useBoard } from './board-context'
import { ColorPicker } from './color-picker'

export type FrameNode = Node<{ item: ComboFrame }, 'frame'>

/** A box behind the cards that groups what lies inside it. */
export function FrameOnBoard({
  data: { item },
  selected,
}: NodeProps<FrameNode>) {
  const { onChange, readOnly, locked } = useBoard()
  const { paper, line } = boardColor(item.color)
  const fixed = locked.has(item.id)
  const update = (part: Partial<ComboFrame>) =>
    onChange((combo) => updateItem(combo, item.id, part))
  return (
    <div
      role='group'
      aria-label={`กรอบ ${item.name || 'ไม่มีชื่อ'}`}
      className={cn(
        'group size-full rounded-xl border-2',
        selected && 'outline-2 outline-offset-2 outline-primary'
      )}
      style={{ borderColor: line, backgroundColor: `${line}1f` }}
    >
      <NodeResizer
        isVisible={selected && !fixed && !readOnly}
        minWidth={FRAME_MIN.width}
        minHeight={FRAME_MIN.height}
        color={line}
        lineClassName='border-4! border-transparent!'
        handleClassName='z-10 size-4! rounded-full! border-2!'
      />
      <div className='flex items-start justify-between gap-2 p-1.5 text-stone-900'>
        {/* The hidden copy of the name makes the field as wide as it needs. */}
        {(!readOnly || item.name) && (
          <div
            className='grid min-w-0 rounded-md px-2 py-0.5 text-[15px] leading-6 font-bold *:col-start-1 *:row-start-1'
            style={{ backgroundColor: paper }}
          >
            <span aria-hidden className='invisible truncate whitespace-pre'>
              {item.name || 'ชื่อกลุ่ม'}{' '}
            </span>
            <input
              aria-label='ชื่อกลุ่ม'
              // Without this, it is as wide as about 20 letters.
              size={1}
              placeholder='ชื่อกลุ่ม'
              readOnly={readOnly}
              className='nodrag nopan w-full min-w-0 bg-transparent outline-none placeholder:text-stone-500'
              value={item.name}
              onChange={(event) => update({ name: event.target.value })}
            />
          </div>
        )}
        {!readOnly && (
          <div
            className={cn(
              'flex shrink-0 rounded-md',
              // The lock stays in sight, to show why nothing moves.
              !item.locked && onHover(selected)
            )}
            style={{ backgroundColor: paper }}
          >
            <ColorPicker
              label='เปลี่ยนสีกรอบ'
              value={item.color}
              onChange={(color) => update({ color })}
            />
            <button
              type='button'
              aria-pressed={item.locked}
              aria-label='ล็อคกรอบ'
              title={item.locked ? 'ปลดล็อค' : 'ล็อคกรอบและของข้างใน'}
              className={paperButton}
              onClick={() => update({ locked: !item.locked })}
            >
              {item.locked ? <Lock /> : <LockOpen />}
            </button>
            {!fixed && (
              <button
                type='button'
                aria-label='ลบกรอบ'
                title='ลบกรอบ ของข้างในยังอยู่'
                className={paperButton}
                onClick={() =>
                  onChange((combo) => removeItems(combo, [item.id]))
                }
              >
                <X />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
