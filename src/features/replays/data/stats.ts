import { type Cards } from '@/features/lethal/data/card-rules'
import { type Owner, ZONES } from '@/features/lethal/data/puzzle'
import {
  type Frame,
  otherSeat,
  ownerOf,
  type Replay,
  type Seat,
} from './replay'

type Count = Record<Owner, number>

export type TurnStats = {
  turn: number
  /** Whose turn it is. */
  owner: Owner
  /** At the end of the turn. */
  life: Count
  hand: Count
  /** DON!! cards that lie rested or are given to a card at the end. */
  donUsed: number
  donTotal: number
  attacks: number
  /** Power that the defender's cards say they counter with. */
  counter: number
  /** Counter events, whose power is only in their text. */
  counterEvents: number
}

const HAND = ZONES.indexOf('hand')
const LIFE = ZONES.indexOf('life')

/** The last moment of each turn that the file holds. */
export function lastFrames(replay: Replay): Frame[] {
  return [
    ...new Map(replay.frames.map((frame) => [frame.turn, frame])).values(),
  ]
}

export function turnStats(replay: Replay, cards: Cards): TurnStats[] {
  return lastFrames(replay).map((frame) => {
    const { turn, turnPlayer: player } = frame
    const count = (zone: number): Count => {
      const size = (seat: Seat) =>
        replay.pool[frame.sides[seat].zones[zone]].length
      return { me: size(replay.seat), foe: size(otherSeat(replay.seat)) }
    }
    const side = frame.sides[player]
    const given = side.zones
      .flatMap((zone) => replay.pool[zone])
      .reduce((sum, { don = 0 }) => sum + don, 0)
    const actions = replay.actions.filter((action) => action.turn === turn)
    const counters = actions
      .filter(({ type }) => type === 'playCounter')
      .flatMap((action) => action.cards ?? [])
      .map((code) => cards.get(code))
    return {
      turn,
      owner: ownerOf(replay, player),
      life: count(LIFE),
      hand: count(HAND),
      donUsed: side.restedDon + given,
      donTotal: side.don + side.restedDon + given,
      attacks: actions.filter(({ type }) => type === 'declareAttack').length,
      counter: counters.reduce((sum, card) => sum + (card?.counter ?? 0), 0),
      counterEvents: counters.filter((card) => card?.type === 'Event').length,
    }
  })
}
