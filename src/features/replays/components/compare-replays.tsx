import { type ReactNode, useMemo, useState } from 'react'
import { PanelRightClose, PanelRightOpen } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Board } from '@/features/lethal/components/board'
import { type Cards } from '@/features/lethal/data/card-rules'
import { actionsBefore, actionText, cardName } from '../data/action-text'
import { pairFrames } from '../data/compare'
import { holdOf } from '../data/playback'
import { boardAt, type Notes, ownerOf, type Replay } from '../data/replay'
import { type Names } from '../replays-api'
import { usePlayer } from '../use-player'
import { ChoicePopup } from './choice-popup'
import { GameDetails } from './game-details'
import { HiddenButton } from './hidden-button'
import { PlayerBar } from './player-bar'

const who = { me: 'เรา', foe: 'คู่แข่ง' }

export type Game = {
  title: string
  replay: Replay
  names: Names
  notes: Notes
  onNotes?: (notes: Notes) => void
}

/** Two games from the same start, moved together turn by turn. */
export function CompareReplays({
  games,
  cards,
  heading,
}: {
  games: [Game, Game]
  cards: Cards
  heading: (buttons: ReactNode) => ReactNode
}) {
  const [one, other] = games
  const pairs = useMemo(
    () => pairFrames(one.replay, other.replay),
    [one.replay, other.replay]
  )
  const [showsHidden, setShowsHidden] = useState(true)
  const [isOpen, setOpen] = useState(true)
  const [flipped, setFlipped] = useState(false)
  const player = usePlayer(
    pairs.map((pair) =>
      Math.max(...pair.map((at, i) => games[i].replay.frames[at].turn))
    ),
    (at) =>
      Math.max(
        ...pairs[at].map((place, i) =>
          // A game that waits has nothing new to look at.
          place === pairs[at - 1]?.[i] ? 0 : holdOf(games[i].replay, place)
        )
      )
  )
  return (
    <>
      {heading(
        <>
          <HiddenButton shows={showsHidden} onChange={setShowsHidden} />
          <Button size='sm' variant='outline' onClick={() => setOpen(!isOpen)}>
            {isOpen ? <PanelRightClose /> : <PanelRightOpen />}
            {isOpen ? 'ซ่อนรายละเอียด' : 'แสดงรายละเอียด'}
          </Button>
        </>
      )}
      <div className='grid gap-3 lg:grid-cols-2'>
        {games.map((game, i) => (
          <Half
            key={game.title}
            game={game}
            index={pairs[player.index][i]}
            speed={player.speed}
            cards={cards}
            showsHidden={showsHidden}
            flipped={flipped}
            isOpen={isOpen}
            onIndex={(at) => player.goTo(pairs.findIndex((p) => p[i] >= at))}
            onStop={player.stop}
          />
        ))}
      </div>
      <PlayerBar
        text={<span className='font-semibold'>เทิร์น {player.turn}</span>}
        player={player}
        flipped={flipped}
        onPlay={player.togglePlay}
        onFlip={() => setFlipped(!flipped)}
      />
    </>
  )
}

function Half({
  game: { title, replay, names, notes, onNotes },
  index,
  speed,
  cards,
  showsHidden,
  flipped,
  isOpen,
  onIndex,
  onStop,
}: {
  game: Game
  index: number
  speed: number
  cards: Cards
  showsHidden: boolean
  flipped: boolean
  isOpen: boolean
  onIndex: (index: number) => void
  onStop: () => void
}) {
  const frame = replay.frames[index]
  const sides = useMemo(
    () => boardAt(replay, frame, cards, showsHidden),
    [replay, frame, cards, showsHidden]
  )
  const just = actionsBefore(replay, index)
  const isOver = index === replay.frames.length - 1
  return (
    <section
      aria-label={title}
      className='min-w-0 space-y-2 [--board-card:9.7cqw] [--board-hands:280] [--board-room:14rem]'
    >
      <div className='flex flex-wrap items-center gap-2'>
        <h2 className='font-bold'>{title}</h2>
        {replay.winner !== null && (
          <Badge
            variant={replay.winner === replay.seat ? 'default' : 'secondary'}
          >
            {replay.winner === replay.seat ? 'ชนะ' : 'แพ้'}
          </Badge>
        )}
        {isOver && (
          <span className='text-sm text-muted-foreground'>
            จบเกมในเทิร์น {frame.turn}
          </span>
        )}
      </div>
      {/* Two lines, so that the boards stay side by side. */}
      <p className='line-clamp-2 min-h-8 text-xs wrap-anywhere'>
        {just
          .map(
            (action) =>
              `${who[ownerOf(replay, action.player)]}: ${actionText(action, cardName(cards))}`
          )
          .join(' · ')}
      </p>
      <Board
        sides={sides}
        names={names}
        cards={cards}
        fighting={frame.fight}
        motion={{ at: index, speed }}
        flipped={flipped}
        onPiece={onStop}
      >
        <ChoicePopup
          // Open again at each moment.
          key={index}
          replay={replay}
          actions={just}
          turn={frame.turn}
          turnOwner={ownerOf(replay, frame.turnPlayer)}
          cards={cards}
          showsHidden={showsHidden}
        />
      </Board>
      {isOpen && (
        <GameDetails
          replay={replay}
          index={index}
          cards={cards}
          notes={notes}
          onNotes={onNotes}
          onIndex={onIndex}
          onWrite={onStop}
        />
      )}
    </section>
  )
}
