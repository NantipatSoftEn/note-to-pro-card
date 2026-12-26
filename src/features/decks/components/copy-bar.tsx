import { Panel } from '@xyflow/react'
import { ClipboardPaste, Copy, SquareMousePointer, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { pill } from './pill'

/** The buttons over a board to pick several items, copy them and paste them. */
export function CopyBar({
  picking,
  picked,
  copied,
  onPicking,
  onCopy,
  onPaste,
}: {
  /** Whether several items are being picked. */
  picking: boolean
  /** How many items are selected, and how many were copied. */
  picked: number
  copied: number
  onPicking: () => void
  onCopy: () => void
  onPaste: () => void
}) {
  return (
    <Panel position='bottom-center' className='w-max max-w-[75%]'>
      {picking && picked === 0 && (
        <p className='pointer-events-none mx-auto mb-2 w-fit rounded-full bg-primary px-3 py-1 text-center text-sm text-primary-foreground shadow'>
          แตะทีละชิ้น หรือลากคลุมทั้งชิ้น
        </p>
      )}
      <div className='mx-auto flex w-fit flex-wrap justify-center gap-1.5 rounded-3xl border bg-card p-1.5 shadow'>
        <button
          type='button'
          aria-pressed={picking}
          className={pill(picking)}
          onClick={onPicking}
        >
          {picking ? <X /> : <SquareMousePointer />}
          {/* Leaves room for the other buttons on a phone. */}
          <span className={cn(picking && picked > 0 && 'max-sm:sr-only')}>
            {picking ? 'เลิกเลือก' : 'เลือกหลายชิ้น'}
          </span>
        </button>
        {picked > 0 && (
          <button
            type='button'
            title='คัดลอก (Ctrl+C)'
            className={pill(true)}
            onClick={onCopy}
          >
            <Copy /> คัดลอก {picked}
          </button>
        )}
        {copied > 0 && (
          <button
            type='button'
            title='วาง (Ctrl+V)'
            className={pill()}
            onClick={onPaste}
          >
            <ClipboardPaste /> วาง {copied}
          </button>
        )}
      </div>
    </Panel>
  )
}
