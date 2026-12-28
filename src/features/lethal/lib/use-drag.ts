import {
  type MouseEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from 'react'

export type Drag = {
  /** The `data-piece` of what is dragged. */
  source: string
  /** The middle of the source, and where the pointer is now. */
  from: { x: number; y: number }
  at: { x: number; y: number }
  /** False while a finger only rests on the source. */
  moved: boolean
  /** Names of the places that take it, and the one under the pointer. */
  drops: string[]
  over: string | null
}

export type DragActions = {
  /** Names of the places that take it. None means that it stays put. */
  dropsOf: (source: string) => string[]
  onStart: () => void
  onDrop: (source: string, drop: string, at: Drag['at']) => void
}

/** How far a mouse moves before a press becomes a drag. */
const SLOP = 6
/** How long a finger rests on a card first. A quicker one scrolls the page. */
const HOLD = 180

/** The innermost of the places at a point. */
function dropAt(x: number, y: number, drops: string[]): string | null {
  let element = document.elementFromPoint(x, y)
  while (element) {
    const { drop, piece } = (element as HTMLElement).dataset
    const name = drop ?? piece
    if (name && drops.includes(name)) return name
    element = element.parentElement
  }
  return null
}

/**
 * Drags elements that have a `data-piece` onto those named by `data-piece` or
 * `data-drop`. A press without a drag is still a click.
 */
export function useDrag(actions: DragActions | undefined) {
  const root = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const isDragging = useRef(false)
  const skipsClick = useRef(false)
  const stop = useRef<(() => void) | null>(null)

  useEffect(() => {
    const element = root.current
    // React listens passively, which could not keep the page from scrolling.
    const holdPage = (event: TouchEvent) => {
      if (isDragging.current && event.cancelable) event.preventDefault()
    }
    element?.addEventListener('touchmove', holdPage, { passive: false })
    return () => {
      element?.removeEventListener('touchmove', holdPage)
      stop.current?.()
    }
  }, [])

  const onPointerDown = (event: PointerEvent) => {
    skipsClick.current = false
    if (!actions || event.button !== 0 || !event.isPrimary) return
    const element = (event.target as Element).closest<HTMLElement>(
      '[data-piece]'
    )
    const source = element?.dataset.piece
    if (!element || !source) return
    const drops = actions.dropsOf(source)
    if (drops.length === 0) return

    const isTouch = event.pointerType === 'touch'
    const start = { x: event.clientX, y: event.clientY }
    const rect = element.getBoundingClientRect()
    const from = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    }
    const distance = (x: number, y: number) =>
      Math.hypot(x - start.x, y - start.y)
    const show = (x: number, y: number) =>
      setDrag((drag) => ({
        source,
        from,
        at: { x, y },
        moved: drag?.moved || distance(x, y) >= SLOP,
        drops,
        over: dropAt(x, y, drops),
      }))
    const begin = () => {
      isDragging.current = true
      actions.onStart()
      show(start.x, start.y)
    }
    const timer = isTouch ? window.setTimeout(begin, HOLD) : undefined

    const end = () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', end)
      window.removeEventListener('keydown', key)
      skipsClick.current = isDragging.current
      isDragging.current = false
      stop.current = null
      setDrag(null)
    }
    const move = ({
      pointerId,
      clientX: x,
      clientY: y,
    }: globalThis.PointerEvent) => {
      if (pointerId !== event.pointerId) return
      if (!isDragging.current) {
        if (distance(x, y) < SLOP) return
        if (isTouch) return end()
        begin()
      }
      show(x, y)
    }
    const up = ({ pointerId, clientX, clientY }: globalThis.PointerEvent) => {
      if (pointerId !== event.pointerId) return
      const drop = isDragging.current && dropAt(clientX, clientY, drops)
      end()
      if (drop) actions.onDrop(source, drop, { x: clientX, y: clientY })
    }
    const key = ({ key: name }: KeyboardEvent) => {
      if (name === 'Escape' && isDragging.current) end()
    }
    stop.current?.()
    stop.current = end
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', end)
    window.addEventListener('keydown', key)
  }

  return {
    drag,
    rootProps: {
      ref: root,
      onPointerDown,
      onClickCapture: (event: MouseEvent) => {
        if (!skipsClick.current) return
        skipsClick.current = false
        event.preventDefault()
        event.stopPropagation()
      },
      // The browser would drag the picture itself.
      onDragStart: (event: MouseEvent) => event.preventDefault(),
      onContextMenu: (event: MouseEvent) => {
        // A finger that rests on a card also asks for the menu.
        if (stop.current) event.preventDefault()
      },
    },
  }
}
