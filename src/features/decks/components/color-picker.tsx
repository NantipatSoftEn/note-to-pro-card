import { useState } from 'react'
import { Check, Palette } from 'lucide-react'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { BOARD_COLOR_IDS, BOARD_COLORS, type BoardColor } from '../data/combos'
import { paperButton } from './board-context'

/** The set of colours for a note or a box on the board. */
export function ColorPicker({
  label,
  value,
  onChange,
}: {
  label: string
  value: BoardColor
  onChange: (color: BoardColor) => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type='button'
        aria-label={label}
        title={label}
        className={paperButton}
      >
        <Palette />
      </PopoverTrigger>
      <PopoverContent
        aria-label={label}
        className='grid w-auto grid-cols-4 gap-2 p-3'
        // Keys pressed here must not reach the board, which would delete.
        onKeyDown={(event) => event.stopPropagation()}
      >
        {BOARD_COLOR_IDS.map((id) => (
          <button
            key={id}
            type='button'
            aria-label={BOARD_COLORS[id].label}
            title={BOARD_COLORS[id].label}
            aria-pressed={id === value}
            className='grid size-9 place-items-center rounded-full border-4 text-stone-900 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
            style={{
              backgroundColor: BOARD_COLORS[id].paper,
              borderColor: BOARD_COLORS[id].line,
            }}
            onClick={() => {
              onChange(id)
              setOpen(false)
            }}
          >
            {id === value && <Check className='size-4' />}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}
