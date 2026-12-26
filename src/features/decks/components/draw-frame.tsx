import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { useReactFlow } from '@xyflow/react'
import { type Box, FRAME_MIN } from '../data/combos'

type Corner = { x: number; y: number }

const span = (a: Corner, b: Corner): Box => ({
  x: Math.min(a.x, b.x),
  y: Math.min(a.y, b.y),
  width: Math.abs(a.x - b.x),
  height: Math.abs(a.y - b.y),
})

/** Lies over the board, and draws one box from corner to corner. */
export function DrawFrame({
  onDraw,
  onCancel,
}: {
  /** Gets the box in the measure of the board. */
  onDraw: (box: Box) => void
  onCancel: () => void
}) {
  const { screenToFlowPosition } = useReactFlow()
  const [start, setStart] = useState<Corner | null>(null)
  /** Where the layer lies on the screen. */
  const [origin, setOrigin] = useState<Corner>({ x: 0, y: 0 })
  const [end, setEnd] = useState<Corner | null>(null)

  const cancel = useRef(onCancel)
  useEffect(() => {
    cancel.current = onCancel
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // Escape would close the full screen too.
      event.stopPropagation()
      cancel.current()
    }
    window.addEventListener('keydown', onKey, { capture: true })
    return () => window.removeEventListener('keydown', onKey, { capture: true })
  }, [])

  const at = (event: PointerEvent) => ({ x: event.clientX, y: event.clientY })
  const finish = (event: PointerEvent) => {
    if (!start) return
    const box = span(
      screenToFlowPosition(start),
      screenToFlowPosition(at(event))
    )
    onDraw({
      x: Math.round(box.x),
      y: Math.round(box.y),
      // A tap, or a very small box, still leaves room for a card.
      width: Math.round(Math.max(box.width, FRAME_MIN.width)),
      height: Math.round(Math.max(box.height, FRAME_MIN.height)),
    })
  }

  const area = start && end && span(start, end)
  return (
    <div
      data-testid='draw-frame'
      className='absolute inset-0 z-10 cursor-crosshair touch-none bg-primary/5'
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return
        event.currentTarget.setPointerCapture(event.pointerId)
        setOrigin(event.currentTarget.getBoundingClientRect())
        setStart(at(event))
        setEnd(at(event))
      }}
      onPointerMove={(event) => {
        if (start && event.isPrimary) setEnd(at(event))
      }}
      onPointerUp={(event) => {
        if (event.isPrimary) finish(event)
      }}
      onPointerCancel={onCancel}
    >
      <p className='pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit max-w-[90%] rounded-full bg-primary px-3 py-1 text-center text-sm text-primary-foreground shadow'>
        ลากจากมุมหนึ่งไปอีกมุมเพื่อตีกรอบ
      </p>
      {area && (
        <div
          className='absolute rounded-xl border-2 border-dashed border-primary bg-primary/10'
          style={{
            left: area.x - origin.x,
            top: area.y - origin.y,
            width: area.width,
            height: area.height,
          }}
        />
      )}
    </div>
  )
}
