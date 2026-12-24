import { cn } from '@/lib/utils'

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

/** One DON!! card, or its back. */
export function DonCard({
  back = false,
  className,
}: {
  back?: boolean
  className?: string
}) {
  return (
    <svg
      viewBox='0 0 50 70'
      aria-hidden
      className={cn('block h-full w-full', className)}
    >
      <rect
        x='0.75'
        y='0.75'
        width='48.5'
        height='68.5'
        rx='4'
        fill='#fff'
        stroke={back ? '#20705f' : '#d9a441'}
        strokeWidth='1.5'
      />
      {back ? (
        <g fill='none' stroke='#20705f' strokeWidth='1.2'>
          <circle cx='25' cy='35' r='15' />
          <circle cx='25' cy='35' r='10' strokeDasharray='1.5 1.5' />
          <path d='M25 17v36M7 35h36' />
        </g>
      ) : (
        <>
          <path
            d='M25 35L4 6h6zM25 35L17 4h5zM25 35L30 4h5zM25 35L41 6h5zM25 35L4 24v5zM25 35L46 24v5zM25 35L4 64h6zM25 35L17 66h5zM25 35L30 66h5zM25 35L41 64h5zM25 35L4 42v5zM25 35L46 42v5z'
            fill='#111'
            opacity='0.55'
          />
          <rect x='3' y='25' width='44' height='20' fill='#fff' />
          <text
            x='25'
            y='40.5'
            textAnchor='middle'
            fontSize='15'
            fontWeight='900'
            fontStyle='italic'
            fill='#111'
          >
            DON!!
          </text>
        </>
      )}
    </svg>
  )
}
