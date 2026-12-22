/** Bars for the number of cards at each cost, with the count on each bar. */
export function CostCurve({ curve }: { curve: number[] }) {
  const highest = Math.max(1, ...curve)
  return (
    <figure className='space-y-2'>
      <figcaption className='text-sm font-medium'>
        จำนวนการ์ดตามคอสต์
      </figcaption>
      <ol className='flex h-28 items-stretch gap-1'>
        {curve.map((count, cost) => {
          const label = cost === 10 ? '10+' : String(cost)
          return (
            <li
              key={cost}
              title={`คอสต์ ${label}: ${count} ใบ`}
              className='flex flex-1 flex-col items-center text-[11px] tabular-nums'
            >
              <span className='flex w-full grow flex-col items-center justify-end border-b'>
                <span>{count || ''}</span>
                <span
                  className='w-full max-w-6 rounded-t bg-primary'
                  style={{ height: `${(count / highest) * 75}%` }}
                />
              </span>
              <span className='pt-1 text-muted-foreground'>
                <span className='sr-only'>คอสต์ </span>
                {label}
              </span>
            </li>
          )
        })}
      </ol>
    </figure>
  )
}
