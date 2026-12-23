import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** A value between a minus and a plus button. */
export function Stepper({
  label,
  value,
  onStep,
}: {
  label: string
  value: number | string
  onStep: (by: 1 | -1) => void
}) {
  return (
    <div
      role='group'
      aria-label={label}
      className='flex items-center justify-between gap-2 text-sm'
    >
      <span>{label}</span>
      <span className='flex items-center gap-1'>
        <Button
          size='icon'
          variant='outline'
          className='size-8'
          aria-label={`ลด${label}`}
          onClick={() => onStep(-1)}
        >
          <Minus />
        </Button>
        <span className='min-w-12 text-center font-semibold tabular-nums'>
          {value}
        </span>
        <Button
          size='icon'
          variant='outline'
          className='size-8'
          aria-label={`เพิ่ม${label}`}
          onClick={() => onStep(1)}
        >
          <Plus />
        </Button>
      </span>
    </div>
  )
}
