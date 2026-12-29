import { actionsBefore } from './action-text'
import { choiceOf } from './choice'
import { type Replay } from './replay'

export const SPEEDS = [0.5, 1, 2, 4]

/** How long a moment stays on the screen at normal speed, in milliseconds. */
export function holdOf(replay: Replay, index: number): number {
  const done = actionsBefore(replay, index)
  // Nothing to read, such as a step of the rules.
  if (done.length === 0) return 600
  // Long enough to look through the cards of the popup.
  if (done.some(choiceOf)) return 3500
  const isBattle = done.some(
    ({ type, battle, ko }) => type === 'declareAttack' || battle || ko
  )
  return isBattle ? 2500 : 1500
}
