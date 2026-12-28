import { type ComponentProps, type ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  X,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { SPEEDS } from '../data/playback'

/** Narrow on phones, so that all of them fit in one row. */
const SIZE = 'h-9 w-8 rounded-lg px-0 sm:w-9'

function BarButton({
  label,
  className,
  ...props
}: ComponentProps<typeof Button> & { label: string }) {
  return (
    <Button
      variant='outline'
      aria-label={label}
      title={label}
      className={cn(SIZE, className)}
      {...props}
    />
  )
}

/** Floats over the bottom of the page and moves through the game. */
export function PlayerBar({
  text,
  index,
  last,
  turn,
  isPlaying,
  speed,
  flipped,
  onIndex,
  onPreviousTurn,
  onNextTurn,
  onPlay,
  onSpeed,
  onFlip,
}: {
  /** What just happened. */
  text: ReactNode
  index: number
  last: number
  turn: number
  isPlaying: boolean
  speed: number
  flipped: boolean
  onIndex: (index: number) => void
  onPreviousTurn: () => void
  onNextTurn: () => void
  onPlay: () => void
  onSpeed: (speed: number) => void
  onFlip: () => void
}) {
  return (
    <section
      aria-label='เลื่อนดูเกม'
      className='sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-30 mx-auto w-full max-w-full space-y-1.5 rounded-2xl border bg-background/95 p-2 shadow-xl backdrop-blur sm:w-fit sm:rounded-3xl sm:px-4'
    >
      <p
        aria-live={isPlaying ? 'off' : 'polite'}
        // The buttons alone set the width, so that they never move.
        className='min-h-4 w-0 min-w-full text-center text-xs wrap-anywhere'
      >
        {text}
      </p>
      <div className='flex flex-wrap items-center justify-center gap-1 sm:flex-nowrap sm:gap-2'>
        <BarButton
          label={isPlaying ? 'หยุด' : 'เล่น'}
          variant='default'
          onClick={onPlay}
        >
          {isPlaying ? <Pause /> : <Play />}
        </BarButton>
        <BarButton
          label='ต้นเทิร์นก่อน'
          disabled={index === 0}
          onClick={onPreviousTurn}
        >
          <SkipBack />
        </BarButton>
        <BarButton
          label='จังหวะก่อน'
          disabled={index === 0}
          onClick={() => onIndex(index - 1)}
        >
          <ChevronLeft />
        </BarButton>
        <input
          type='range'
          aria-label='จังหวะ'
          aria-valuetext={`จังหวะ ${index + 1} จาก ${last + 1} เทิร์น ${turn}`}
          // On phones it has a row of its own with the numbers.
          className='order-first h-6 min-w-0 flex-1 basis-[calc(100%-5rem)] cursor-pointer accent-foreground sm:order-none sm:w-72 sm:min-w-20 sm:flex-auto sm:basis-auto'
          min={0}
          max={last}
          value={index}
          onChange={(event) => onIndex(Number(event.target.value))}
        />
        <BarButton
          label='จังหวะถัดไป'
          disabled={index === last}
          onClick={() => onIndex(index + 1)}
        >
          <ChevronRight />
        </BarButton>
        <BarButton
          label='เทิร์นถัดไป'
          disabled={index === last}
          onClick={onNextTurn}
        >
          <SkipForward />
        </BarButton>
        <span className='order-first w-18 shrink-0 text-center text-xs font-semibold whitespace-nowrap text-muted-foreground tabular-nums sm:order-none'>
          {index + 1} / {last + 1}
        </span>
        <select
          aria-label='ความเร็ว'
          title='ความเร็ว'
          // Phones zoom in on a field with smaller letters.
          className='h-9 w-13 appearance-none rounded-lg border bg-background text-center text-base font-semibold tabular-nums outline-none [text-align-last:center] hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring md:text-sm'
          value={speed}
          onChange={(event) => onSpeed(Number(event.target.value))}
        >
          {SPEEDS.map((value) => (
            <option key={value} value={value}>
              {value}×
            </option>
          ))}
        </select>
        <BarButton
          label='สลับฝั่ง'
          aria-pressed={flipped}
          className={cn('md:w-auto md:px-3', flipped && 'bg-accent')}
          onClick={onFlip}
        >
          <ArrowDownUp />
          <span className='text-xs max-md:hidden'>สลับฝั่ง</span>
        </BarButton>
        <Button asChild variant='destructive' className={SIZE}>
          <Link to='/replays' aria-label='ออกจากรีเพลย์' title='ออกจากรีเพลย์'>
            <X />
          </Link>
        </Button>
      </div>
    </section>
  )
}
