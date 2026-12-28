import { type RefObject, useLayoutEffect, useRef } from 'react'

export type Point = { x: number; y: number }

/** Bends to one side, so that it does not hide the cards between. */
const bendOf = (from: Point, at: Point): Point => ({
  x: (from.x + at.x) / 2 + (at.y - from.y) * 0.15,
  y: (from.y + at.y) / 2 - (at.x - from.x) * 0.15,
})

/** Where the tip is, and which way it points, after a part of the way. */
function tipAt(from: Point, at: Point, part: number) {
  const bend = bendOf(from, at)
  const mix = (a: Point, b: Point) => ({
    x: a.x + (b.x - a.x) * part,
    y: a.y + (b.y - a.y) * part,
  })
  const start = mix(from, bend)
  const end = mix(bend, at)
  const { x, y } = mix(start, end)
  // Both ends of the last stretch, because the points meet at the target.
  const [a, b] = part < 1 ? [start, end] : [bend, at]
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  return `translate(${x}px, ${y}px) rotate(${angle}deg)`
}

/** An arrow from a card to what it attacks, inside an SVG drawing. */
export function AttackArrow({
  from,
  at,
  color,
  group,
}: {
  from: Point
  at: Point
  color: string
  group?: RefObject<SVGGElement | null>
}) {
  const bend = bendOf(from, at)
  const line = {
    d: `M${from.x} ${from.y}Q${bend.x} ${bend.y} ${at.x} ${at.y}`,
    pathLength: 1,
    fill: 'none',
    strokeLinecap: 'round' as const,
  }
  return (
    <g ref={group}>
      <path {...line} stroke='#fff' strokeWidth='12' />
      <path {...line} stroke={color} strokeWidth='7' />
      <path
        d='M14 0L-14 -15L-7 0L-14 15Z'
        style={{ transform: tipAt(from, at, 1) }}
        fill={color}
        stroke='#fff'
        strokeWidth='2.5'
        strokeLinejoin='round'
      />
    </g>
  )
}

/** How long the arrow flies, and how long it is seen, in milliseconds. */
export const ARROW_FLIGHT = 350
const ARROW_LIFE = 1400
const TIP_STOPS = Array.from({ length: 11 }, (_, i) => i / 10)

/** The arrow of an attack that was declared: it flies out, stays, and fades. */
export function FlyingArrow({
  from,
  at,
  speed,
  onEnd,
}: {
  from: Point
  at: Point
  speed: number
  onEnd: () => void
}) {
  const group = useRef<SVGGElement>(null)
  // It flies once. A new attack is a new arrow.
  const flight = useRef({ from, at, speed, onEnd })
  useLayoutEffect(() => {
    const element = group.current
    if (!element) return
    const { from, at, speed, onEnd } = flight.current
    const [edge, line, tip] = element.children
    const duration = ARROW_FLIGHT / speed
    const flights = [
      ...[edge, line].map((path) =>
        path.animate(
          [
            { strokeDasharray: '1 1', strokeDashoffset: 1 },
            { strokeDasharray: '1 1', strokeDashoffset: 0 },
          ],
          duration
        )
      ),
      tip.animate(
        TIP_STOPS.map((part) => ({ transform: tipAt(from, at, part) })),
        duration
      ),
    ]
    const life = element.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
      { duration: ARROW_LIFE / speed, fill: 'forwards' }
    )
    life.onfinish = onEnd
    return () => [...flights, life].forEach((animation) => animation.cancel())
  }, [])
  return (
    <svg
      data-testid='flying-arrow'
      className='absolute inset-0 h-full w-full overflow-visible drop-shadow-lg'
    >
      <AttackArrow from={from} at={at} color='#dc2626' group={group} />
    </svg>
  )
}
