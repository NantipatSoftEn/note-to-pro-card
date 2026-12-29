import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { ClipboardCopy, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { Board } from '@/features/lethal/components/board'
import { FloatingPanel } from '@/features/lethal/components/floating-panel'
import { PieceInfo } from '@/features/lethal/components/piece-tools'
import { type Cards } from '@/features/lethal/data/card-rules'
import { findPiece, pileOf } from '@/features/lethal/data/game'
import {
  actionsBefore,
  actionText,
  cardName,
  playedActions,
} from '../data/action-text'
import { holdOf } from '../data/playback'
import { boardAt, type Notes, ownerOf, type Replay } from '../data/replay'
import { replayPrompt } from '../data/replay-prompt'
import { turnStats } from '../data/stats'
import { type Names } from '../replays-api'
import { ChoicePopup } from './choice-popup'
import { PlayerBar } from './player-bar'
import { TurnActions } from './turn-actions'
import { TurnStatsTable } from './turn-stats'

const who = { me: 'เรา', foe: 'คู่แข่ง' }

/** Fields where the arrow keys already do something. */
const usesArrows = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.closest('input, textarea, select, [role=tab], [role=dialog]') !== null

/** Fields and buttons where the space bar already does something. */
const usesSpace = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.closest('input, textarea, select, button, a, [role=dialog]') !== null

/** A game on the board, one moment at a time or played like a film. */
export function ReplayViewer({
  replay,
  names,
  notes,
  cards,
  heading,
  onNotes,
}: {
  replay: Replay
  names: Names
  notes: Notes
  cards: Cards
  /** Who plays, given the buttons that belong to the game. */
  heading: (buttons: ReactNode) => ReactNode
  /** Missing when the notes are someone else's. */
  onNotes?: (notes: Notes) => void
}) {
  const { frames } = replay
  const [index, setIndex] = useState(0)
  const [showsHidden, setShowsHidden] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const [wantsPlay, setWantsPlay] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [flipped, setFlipped] = useState(false)
  const last = frames.length - 1
  const isPlaying = wantsPlay && index < last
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

  const togglePlay = () => {
    // The end has nothing left to play, so it starts over.
    if (index === last) goTo(0)
    setWantsPlay(!isPlaying)
    setSelected(null)
  }
  useEffect(() => {
    if (!isPlaying) return
    const timer = setTimeout(
      () => {
        setIndex(index + 1)
        // Going back from the end does not start the game again.
        if (index + 1 === last) setWantsPlay(false)
      },
      holdOf(replay, index) / speed
    )
    return () => clearTimeout(timer)
  }, [isPlaying, replay, index, last, speed])

  const move = useRef({ goTo, togglePlay })
  useEffect(() => {
    move.current = { goTo, togglePlay }
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (event.key === ' ') {
        if (event.repeat || usesSpace(event.target)) return
        move.current.togglePlay()
      } else if (usesArrows(event.target)) return
      else if (event.key === 'ArrowLeft') move.current.goTo(index - 1)
      else if (event.key === 'ArrowRight') move.current.goTo(index + 1)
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

  const just = actionsBefore(replay, index)
  const played = playedActions(replay, ({ action }) => action.turn === turn)
  /** The first moment at which the action is done. */
  const frameOf = (step: number) => {
    const found = frames.findIndex((item) => item.step >= step)
    return found === -1 ? frames.length - 1 : found
  }

  return (
    <>
      {/* Leaves room for the player bar below the board. On wide screens the
          heading goes beside the board, and thinner hands let it grow. */}
      <div className='space-y-3 [--board-room:11rem] xl:grid xl:grid-cols-[minmax(0,1fr)_17rem] xl:grid-rows-[auto_minmax(0,1fr)] xl:gap-3 xl:space-y-0 xl:[--board-card:9.7cqw] xl:[--board-hands:280] xl:[--board-room:7rem]'>
        <div className='xl:col-start-2'>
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
              <Button
                size='sm'
                variant='outline'
                onClick={() => void copyPrompt()}
              >
                <ClipboardCopy /> คัดลอกให้ AI
              </Button>
            </>
          )}
        </div>
        <div className='xl:col-start-1 xl:row-span-2 xl:row-start-1'>
          <Board
            sides={sides}
            names={names}
            cards={cards}
            selected={selected}
            fighting={frame.fight}
            motion={{ at: index, speed }}
            flipped={flipped}
            onPiece={(id) => {
              setWantsPlay(false)
              setSelected(id === selected ? null : id)
            }}
          >
            <ChoicePopup
              // Open again at each moment.
              key={index}
              replay={replay}
              actions={just}
              turn={turn}
              turnOwner={ownerOf(replay, frame.turnPlayer)}
              cards={cards}
              showsHidden={showsHidden}
            />
          </Board>
        </div>
        <TurnActions
          replay={replay}
          turn={turn}
          played={played}
          cards={cards}
          isCurrent={(step) => frameOf(step) === index}
          onStep={(step) => goTo(frameOf(step))}
        />
      </div>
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
      <Tabs defaultValue='notes'>
        <TabsList>
          <TabsTrigger value='notes'>โน้ต</TabsTrigger>
          <TabsTrigger value='stats'>สถิติ</TabsTrigger>
        </TabsList>
        <TabsContent value='notes' className='max-w-3xl'>
          <TurnNote
            key={turn}
            turn={turn}
            notes={notes}
            onNotes={onNotes}
            // The next turn would take the field away.
            onWrite={() => setWantsPlay(false)}
          />
        </TabsContent>
        <TabsContent value='stats'>
          <TurnStatsTable
            stats={stats}
            current={turn}
            onTurn={(wanted) => goTo(firstOf(wanted))}
          />
        </TabsContent>
      </Tabs>
      <PlayerBar
        text={
          <>
            <span className='font-semibold'>
              เทิร์น {turn} ({who[ownerOf(replay, frame.turnPlayer)]})
            </span>{' '}
            {just
              .map(
                (action) =>
                  `${who[ownerOf(replay, action.player)]}: ${actionText(action, name)}`
              )
              .join(' · ')}
          </>
        }
        index={index}
        last={last}
        turn={turn}
        isPlaying={isPlaying}
        speed={speed}
        flipped={flipped}
        onIndex={goTo}
        onPreviousTurn={previousTurn}
        onNextTurn={nextTurn}
        onPlay={togglePlay}
        onSpeed={setSpeed}
        onFlip={() => setFlipped(!flipped)}
      />
    </>
  )
}

function TurnNote({
  turn,
  notes,
  onNotes,
  onWrite,
}: {
  turn: number
  notes: Notes
  onNotes?: (notes: Notes) => void
  onWrite: () => void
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
            onFocus={onWrite}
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
