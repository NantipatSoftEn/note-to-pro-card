import { cn } from '@/lib/utils'
import { DON_PICTURE } from '@/features/cards/data/picture'

/** The back of a deck card. Drawn here, so it carries no one's artwork. */
export function CardBack({ className }: { className?: string }) {
  return (
    <svg
      viewBox='0 0 63 88'
      aria-hidden
      className={cn('block h-full w-full', className)}
    >
      <rect width='63' height='88' rx='4' fill='#1d1f4b' />
      <rect
        x='3'
        y='3'
        width='57'
        height='82'
        rx='2.5'
        fill='none'
        stroke='#c9a44c'
        strokeWidth='0.6'
      />
      <g fill='none' stroke='#c9a44c' strokeWidth='0.8'>
        <circle cx='31.5' cy='44' r='19' />
        <circle cx='31.5' cy='44' r='13' strokeDasharray='1.5 1.5' />
      </g>
      <path
        d='M31.5 21l4.5 18.5L54.5 44 36 48.5 31.5 67 27 48.5 8.5 44 27 39.500z'
        fill='#c9a44c'
      />
      <path d='M31.5 34l3 7 7 3-7 3-3 7-3-7-7-3 7-3z' fill='#1d1f4b' />
    </svg>
  )
}

/** One DON!! card. */
export function DonCard({ className }: { className?: string }) {
  return (
    <svg
      viewBox='0 0 50 70'
      aria-hidden
      className={cn('block h-full w-full', className)}
    >
      <DonFace width={50} height={70} />
    </svg>
  )
}

/** A DON!! card inside a drawing, black until it has loaded. */
export function DonFace({ width, height }: { width: number; height: number }) {
  return (
    <>
      <rect width={width} height={height} rx={width * 0.06} fill='#000' />
      <image
        href={DON_PICTURE}
        width={width}
        height={height}
        preserveAspectRatio='none'
      />
    </>
  )
}
