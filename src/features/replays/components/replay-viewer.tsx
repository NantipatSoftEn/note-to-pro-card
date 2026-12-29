import { type ReactNode, useMemo, useState } from 'react'
import { ClipboardCopy } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Board } from '@/features/lethal/components/board'
import { FloatingPanel } from '@/features/lethal/components/floating-panel'
import { PieceInfo } from '@/features/lethal/components/piece-tools'
import { type Cards } from '@/features/lethal/data/card-rules'
import { findPiece, pileOf } from '@/features/lethal/data/game'
import { actionsBefore, actionText, cardName } from '../data/action-text'
import { holdOf } from '../data/playback'
import {
  type Action,
  boardAt,
  type Notes,
  ownerOf,
  type Replay,
} from '../data/replay'
import { replayPrompt } from '../data/replay-prompt'
import { type Names } from '../replays-api'
import { usePlayer } from '../use-player'
import { ChoicePopup } from './choice-popup'
import { ShowDetails } from './details'
import { GameDetails } from './game-details'
import { HiddenButton } from './hidden-button'
import { PlayerBar } from './player-bar'

const who = { me: 'เรา', foe: 'คู่แข่ง' }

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
  const [showsHidden, setShowsHidden] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const [flipped, setFlipped] = useState(false)
  const [isOpen, setOpen] = useState(true)
  const player = usePlayer(
    frames.map((item) => item.turn),
    (at) => holdOf(replay, at)
  )
  const { index, speed, turn, goTo } = player
  const frame = frames[index]
  const sides = useMemo(
    () => boardAt(replay, frame, cards, showsHidden),
    [replay, frame, cards, showsHidden]
  )
  const name = cardName(cards)
  const place = findPiece(sides, selected)

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(replayPrompt(replay, notes, cards))
      toast.success('คัดลอกแล้ว นำไปวางใน AI ได้เลย')
    } catch {
      toast.error('คัดลอกไม่สำเร็จ')
    }
  }

  const just = actionsBefore(replay, index)
  const says = (action: Action) =>
    `${who[ownerOf(replay, action.player)]}: ${actionText(action, name)}`

  return (
    <>
      {/* Leaves room for the player bar below the board. On wide screens the
          heading goes beside the board, and thinner hands let it grow. */}
      <div
        className={cn(
          'space-y-3 [--board-room:11rem] xl:grid xl:grid-rows-[auto_minmax(0,1fr)] xl:gap-3 xl:space-y-0 xl:[--board-card:9.7cqw] xl:[--board-hands:280] xl:[--board-room:7rem]',
          isOpen
            ? 'xl:grid-cols-[minmax(0,1fr)_17rem]'
            : 'xl:grid-cols-[minmax(0,1fr)_auto]'
        )}
      >
        <div className={cn('xl:col-start-2', !isOpen && 'xl:hidden')}>
          {heading(
            <>
              <HiddenButton shows={showsHidden} onChange={setShowsHidden} />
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
              player.stop()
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
        {isOpen ? (
          // Beside the board it is as high as the board, whatever it holds.
          <div className='xl:relative'>
            <GameDetails
              replay={replay}
              index={index}
              cards={cards}
              notes={notes}
              onNotes={onNotes}
              onIndex={goTo}
              onWrite={player.stop}
              onHide={() => setOpen(false)}
              className='xl:absolute xl:inset-0 xl:h-auto'
            />
          </div>
        ) : (
          <div className='xl:col-start-2 xl:row-start-1'>
            <ShowDetails onShow={() => setOpen(true)} />
          </div>
        )}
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
      <PlayerBar
        text={
          <>
            <span className='font-semibold'>
              เทิร์น {turn} ({who[ownerOf(replay, frame.turnPlayer)]})
            </span>{' '}
            {just.map(says).join(' · ')}
          </>
        }
        player={player}
        flipped={flipped}
        onPlay={() => {
          player.togglePlay()
          setSelected(null)
        }}
        onFlip={() => setFlipped(!flipped)}
      />
    </>
  )
}
