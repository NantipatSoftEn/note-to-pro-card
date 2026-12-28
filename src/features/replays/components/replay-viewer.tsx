import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Eye,
  EyeOff,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Board } from '@/features/lethal/components/board'
import { FloatingPanel } from '@/features/lethal/components/floating-panel'
import { PieceInfo } from '@/features/lethal/components/piece-tools'
import { type Cards } from '@/features/lethal/data/card-rules'
import { findPiece, pileOf } from '@/features/lethal/data/game'
import { actionText, cardName, isQuiet } from '../data/action-text'
import {
  actionsBefore,
  boardAt,
  type Notes,
  ownerOf,
  type Replay,
} from '../data/replay'
import { replayPrompt } from '../data/replay-prompt'
import { turnStats } from '../data/stats'
import { TurnStatsTable } from './turn-stats'

const who = { me: 'เรา', foe: 'คู่แข่ง' }

/** Fields where the arrow keys already do something. */
const usesArrows = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.closest('input, textarea, [role=tab], [role=dialog]') !== null

/** A game on the board, one moment at a time. */
export function ReplayViewer({
  replay,
  notes,
  cards,
  heading,
  onNotes,
}: {
  replay: Replay
  notes: Notes
  cards: Cards
  /** The line above the board, given the buttons that belong to the game. */
  heading: (buttons: ReactNode) => ReactNode
  /** Missing when the notes are someone else's. */
  onNotes?: (notes: Notes) => void
}) {
  const { frames } = replay
  const [index, setIndex] = useState(0)
  const [showsHidden, setShowsHidden] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const frame = frames[index]
  const { turn } = frame
  const sides = useMemo(
    () => boardAt(replay, frame, cards, showsHidden),
    [replay, frame, cards, showsHidden]
  )
  const stats = useMemo(() => turnStats(replay, cards), [replay, cards])
  const name = cardName(cards)
  const place = findPiece(sides, selected)

  const goTo = (next: number) =>
    setIndex(Math.min(Math.max(next, 0), frames.length - 1))
  const firstOf = (wanted: number) =>
    frames.findIndex((item) => item.turn === wanted)
  const turns = stats.map((row) => row.turn)
  const at = turns.indexOf(turn)
  const previousTurn = () =>
    // From inside a turn, its own start comes first.
    goTo(firstOf(index > firstOf(turn) ? turn : (turns[at - 1] ?? turn)))
  const nextTurn = () =>
    goTo(at < turns.length - 1 ? firstOf(turns[at + 1]) : frames.length - 1)

  const move = useRef(goTo)
  useEffect(() => {
    move.current = goTo
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (usesArrows(event.target)) return
      if (event.key === 'ArrowLeft') move.current(index - 1)
      else if (event.key === 'ArrowRight') move.current(index + 1)
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index])

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(replayPrompt(replay, notes, cards))
      toast.success('คัดลอกแล้ว นำไปวางใน AI ได้เลย')
    } catch {
      toast.error('คัดลอกไม่สำเร็จ')
    }
  }

  const just = actionsBefore(replay, index).filter((item) => !isQuiet(item))
  const played = replay.actions
    .map((action, i) => ({ action, step: i + 1 }))
    .filter(({ action }) => action.turn === turn && !isQuiet(action))
  /** The first moment at which the action is done. */
  const frameOf = (step: number) => {
    const found = frames.findIndex((item) => item.step >= step)
    return found === -1 ? frames.length - 1 : found
  }

  return (
    <>
      {heading(
        <>
          <Button
            size='sm'
            variant='outline'
            aria-pressed={!showsHidden}
            onClick={() => setShowsHidden(!showsHidden)}
          >
            {showsHidden ? <EyeOff /> : <Eye />}
            {showsHidden ? 'ปิดมือคู่แข่งและไลฟ์' : 'เปิดมือคู่แข่งและไลฟ์'}
          </Button>
          <Button size='sm' variant='outline' onClick={() => void copyPrompt()}>
            <ClipboardCopy /> คัดลอกให้ AI
          </Button>
        </>
      )}
      <Board
        sides={sides}
        cards={cards}
        selected={selected}
        fighting={frame.fight}
        onPiece={(id) => setSelected(id === selected ? null : id)}
      />
      {place && (
        <FloatingPanel
          pieceId={place.piece.id}
          label='การ์ดที่เลือก'
          onClose={() => setSelected(null)}
        >
          <PieceInfo
            place={place}
            cards={cards}
            pile={pileOf(sides, place)}
            onPiece={setSelected}
            onClose={() => setSelected(null)}
          />
        </FloatingPanel>
      )}
      <section
        aria-label='เลื่อนดูเกม'
        className='sticky bottom-0 z-30 space-y-2 rounded-t-lg border bg-background p-3'
      >
        <p aria-live='polite' className='min-h-5 text-sm wrap-anywhere'>
          <span className='font-semibold'>
            เทิร์น {turn} ({who[ownerOf(replay, frame.turnPlayer)]})
          </span>{' '}
          {just
            .map(
              (action) =>
                `${who[ownerOf(replay, action.player)]}: ${actionText(action, name)}`
            )
            .join(' · ')}
        </p>
        <div className='flex items-center gap-1'>
          <Button
            size='icon'
            variant='outline'
            aria-label='ต้นเทิร์นก่อน'
            disabled={index === 0}
            onClick={previousTurn}
          >
            <ChevronFirst />
          </Button>
          <Button
            size='icon'
            variant='outline'
            aria-label='จังหวะก่อน'
            disabled={index === 0}
            onClick={() => goTo(index - 1)}
          >
            <ChevronLeft />
          </Button>
          <input
            type='range'
            aria-label='จังหวะ'
            aria-valuetext={`จังหวะ ${index + 1} จาก ${frames.length} เทิร์น ${turn}`}
            className='min-w-0 flex-1 accent-foreground'
            min={0}
            max={frames.length - 1}
            value={index}
            onChange={(event) => goTo(Number(event.target.value))}
          />
          <Button
            size='icon'
            variant='outline'
            aria-label='จังหวะถัดไป'
            disabled={index === frames.length - 1}
            onClick={() => goTo(index + 1)}
          >
            <ChevronRight />
          </Button>
          <Button
            size='icon'
            variant='outline'
            aria-label='เทิร์นถัดไป'
            disabled={index === frames.length - 1}
            onClick={nextTurn}
          >
            <ChevronLast />
          </Button>
          <span className='ps-2 text-xs text-muted-foreground tabular-nums'>
            {index + 1}/{frames.length}
          </span>
        </div>
      </section>
      <Tabs defaultValue='notes'>
        <TabsList>
          <TabsTrigger value='notes'>โน้ตและการเล่น</TabsTrigger>
          <TabsTrigger value='stats'>สถิติ</TabsTrigger>
        </TabsList>
        <TabsContent value='notes' className='grid gap-4 md:grid-cols-2'>
          <TurnNote key={turn} turn={turn} notes={notes} onNotes={onNotes} />
          <section aria-label='การเล่นในเทิร์นนี้' className='space-y-2'>
            <h2 className='font-semibold'>การเล่นในเทิร์น {turn}</h2>
            <ol className='space-y-0.5 text-sm'>
              {played.map(({ action, step }) => (
                <li key={step}>
                  <button
                    type='button'
                    aria-current={frameOf(step) === index ? 'step' : undefined}
                    className={cn(
                      'w-full rounded px-2 py-1 text-start wrap-anywhere outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring',
                      frameOf(step) === index && 'bg-accent font-medium'
                    )}
                    onClick={() => goTo(frameOf(step))}
                  >
                    {who[ownerOf(replay, action.player)]}:{' '}
                    {actionText(action, name)}
                  </button>
                </li>
              ))}
            </ol>
          </section>
        </TabsContent>
        <TabsContent value='stats'>
          <TurnStatsTable
            stats={stats}
            current={turn}
            onTurn={(wanted) => goTo(firstOf(wanted))}
          />
        </TabsContent>
      </Tabs>
    </>
  )
}

function TurnNote({
  turn,
  notes,
  onNotes,
}: {
  turn: number
  notes: Notes
  onNotes?: (notes: Notes) => void
}) {
  const saved = notes[turn] ?? ''
  const [text, setText] = useState(saved)
  const latest = useRef({ text, notes, onNotes })
  const sent = useRef(saved)
  useEffect(() => {
    latest.current = { text, notes, onNotes }
  })
  const save = () => {
    const now = latest.current
    if (now.text === sent.current) return
    sent.current = now.text
    now.onNotes?.({ ...now.notes, [turn]: now.text })
  }
  // The arrow keys can leave the turn while the field still has the text.
  const leave = useRef(save)
  useEffect(() => {
    const { current } = leave
    return () => current()
  }, [])
  const id = `note-${turn}`
  return (
    <div className='space-y-2'>
      <label htmlFor={id} className='font-semibold'>
        โน้ตเทิร์น {turn}
      </label>
      {onNotes ? (
        <>
          <Textarea
            id={id}
            className='mt-2 min-h-32'
            placeholder='คิดอะไรอยู่ตอนนั้น และควรเล่นต่างไปไหม'
            maxLength={5000}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onBlur={save}
          />
          <p className='text-xs text-muted-foreground'>
            บันทึกเองเมื่อออกจากช่องหรือเปลี่ยนเทิร์น
          </p>
        </>
      ) : (
        <p id={id} className='text-sm wrap-anywhere whitespace-pre-wrap'>
          {saved || 'ไม่มีโน้ตในเทิร์นนี้'}
        </p>
      )}
    </div>
  )
}
