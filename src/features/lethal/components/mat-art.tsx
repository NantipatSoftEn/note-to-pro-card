import { cn } from '@/lib/utils'
import { BACK_PICTURE, DON_PICTURE } from '@/features/cards/data/picture'

/** The back of a deck card, plain blue until its picture has loaded. */
export function CardBack({ className }: { className?: string }) {
  return (
    <svg
      viewBox='0 0 63 88'
      aria-hidden
      className={cn('block h-full w-full', className)}
    >
      <rect width='63' height='88' rx='3' fill='#1a1333' />
      <image
        href={BACK_PICTURE}
        width='63'
        height='88'
        preserveAspectRatio='none'
      />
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
