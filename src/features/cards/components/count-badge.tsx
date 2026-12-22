/** Number of copies, shown on the corner of a card. */
export function CountBadge({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <span className='absolute end-1 bottom-1 rounded-md bg-primary px-1.5 py-0.5 text-xs font-bold text-primary-foreground tabular-nums ring-2 ring-background'>
      ×{count}
    </span>
  )
}
