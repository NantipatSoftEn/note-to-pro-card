import { type Replay } from './replay'

/** Places in the frames of the one game and of the other. */
export type Pair = [number, number]

/**
 * Two games next to each other, turn by turn. The game with less to show in a
 * turn waits for the other one, and a game that is over stays at its end.
 */
export function pairFrames(one: Replay, other: Replay): Pair[] {
  const games = [one, other]
  const turns = new Set(
    games.flatMap(({ frames }) => frames.map(({ turn }) => turn))
  )
  return [...turns]
    .sort((a, b) => a - b)
    .flatMap((turn) => {
      const [left, right] = games.map(({ frames }) => {
        const places = frames.flatMap((frame, i) =>
          frame.turn === turn ? [i] : []
        )
        if (places.length > 0) return places
        const next = frames.findIndex((frame) => frame.turn > turn)
        return [next === -1 ? frames.length - 1 : Math.max(next - 1, 0)]
      })
      const steps = Math.max(left.length, right.length)
      return Array.from(
        { length: steps },
        (_, i): Pair => [
          left[Math.min(i, left.length - 1)],
          right[Math.min(i, right.length - 1)],
        ]
      )
    })
}
