import { useMemo } from 'react'
import { type Cards } from '@/features/lethal/data/card-rules'
import { playedActions } from '../data/action-text'
import { type Notes, type Replay } from '../data/replay'
import { turnStats } from '../data/stats'
import { Details } from './details'

/** What there is to read about the turn that a game stands at. */
export function GameDetails({
  replay,
  index,
  cards,
  notes,
  onNotes,
  onIndex,
  onWrite,
  onHide,
  className,
}: {
  replay: Replay
  index: number
  cards: Cards
  notes: Notes
  /** Missing when the notes can't be changed. */
  onNotes?: (notes: Notes) => void
  onIndex: (index: number) => void
  onWrite: () => void
  onHide?: () => void
  className?: string
}) {
  const { frames } = replay
  const { turn } = frames[index]
  const stats = useMemo(() => turnStats(replay, cards), [replay, cards])
  /** The first moment at which the action is done. */
  const frameOf = (step: number) => {
    const found = frames.findIndex((item) => item.step >= step)
    return found === -1 ? frames.length - 1 : found
  }
  return (
    <Details
      className={className}
      notes={notes}
      onNotes={onNotes}
      onWrite={onWrite}
      onHide={onHide}
      actions={{
        replay,
        turn,
        cards,
        played: playedActions(replay, ({ action }) => action.turn === turn),
        isCurrent: (step) => frameOf(step) === index,
        onStep: (step) => onIndex(frameOf(step)),
      }}
      stats={{
        stats,
        current: turn,
        onTurn: (wanted) =>
          onIndex(frames.findIndex((item) => item.turn === wanted)),
      }}
    />
  )
}
