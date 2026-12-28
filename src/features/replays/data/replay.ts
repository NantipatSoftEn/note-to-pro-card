import { type Cards } from '@/features/lethal/data/card-rules'
import { type Game } from '@/features/lethal/data/game'
import {
  newPiece,
  type Owner,
  type Piece,
  type Side,
  ZONES,
} from '@/features/lethal/data/puzzle'

/** A player's number in the game. 0 and 1 say nothing about who began. */
export type Seat = 0 | 1

export type ReplayPiece = {
  id: string
  code: string
  rested?: boolean
  don?: number
  /** The power that the game showed, with everything that changed it. */
  power?: number
}

export type SideFrame = {
  /** Places in `pool`, one for each of `ZONES`. */
  zones: number[]
  don: number
  restedDon: number
  deck: number
}

export type Frame = {
  /** How many actions were carried out before this moment. */
  step: number
  turn: number
  turnPlayer: Seat
  sides: [SideFrame, SideFrame]
  /** Ids of the cards that fight. */
  fight?: [string, string]
}

export type Action = {
  player: Seat
  type: string
  turn: number
  /** Card numbers. */
  cards?: string[]
  target?: string
  /** What was answered, for actions that answer a question. */
  yes?: boolean
  amount?: number
}

export type ReplayDeck = { leader: string; cards: Record<string, number> }

export type Replay = {
  v: 1
  seat: Seat
  first: Seat
  winner: Seat | null
  decks: [ReplayDeck, ReplayDeck]
  /** The action at place n leads to the moment with step n + 1. */
  actions: Action[]
  /** Moments that the file holds, in order. Some of the game's may be missing. */
  frames: Frame[]
  /** Each arrangement of a zone once, because most moments change only one. */
  pool: ReplayPiece[][]
}

export type Notes = Record<string, string>

export const otherSeat = (seat: Seat): Seat => (seat === 0 ? 1 : 0)
export const ownerOf = (replay: Replay, player: Seat): Owner =>
  player === replay.seat ? 'me' : 'foe'

export const turnsOf = (replay: Replay) =>
  replay.frames[replay.frames.length - 1].turn

/** The actions between the moment before this one and this one. */
export function actionsBefore(replay: Replay, index: number): Action[] {
  const from = index > 0 ? replay.frames[index - 1].step : 0
  return replay.actions.slice(from, replay.frames[index].step)
}

function toPiece(
  { id, code, rested = false, don = 0, power }: ReplayPiece,
  owner: Owner,
  isTurn: boolean,
  cards: Cards
): Piece {
  const printed = cards.get(code)?.power ?? 0
  const shown = power ?? printed + (isTurn ? don * 1000 : 0)
  return {
    ...newPiece(code, { rested, don }),
    id,
    // The board adds our DON!! cards itself, as if it were always our turn.
    power: shown - printed - (owner === 'me' ? don * 1000 : 0),
  }
}

/** A moment as the board of the lethal page shows it. */
export function boardAt(
  replay: Replay,
  frame: Frame,
  cards: Cards,
  showsHidden: boolean
): Pick<Game, Owner> {
  const side = (player: Seat): Side => {
    const owner = ownerOf(replay, player)
    const { zones, don, restedDon } = frame.sides[player]
    const pieces = ZONES.map((zone, i) => {
      const isHidden =
        !showsHidden &&
        (zone === 'life' || (zone === 'hand' && owner === 'foe'))
      return [
        zone,
        replay.pool[zones[i]].map((piece) =>
          isHidden
            ? { ...newPiece(''), id: piece.id }
            : toPiece(piece, owner, frame.turnPlayer === player, cards)
        ),
      ]
    })
    return { ...(Object.fromEntries(pieces) as Side), don, restedDon }
  }
  return { me: side(replay.seat), foe: side(otherSeat(replay.seat)) }
}
