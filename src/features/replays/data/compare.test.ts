import { expect, it } from 'vitest'
import { pairFrames } from './compare'
import { readHar } from './read-har'
import { type Replay } from './replay'
import { sampleHar } from './sample'

const { replay } = readHar(sampleHar())
const withTurns = (turns: number[]): Replay => ({
  ...replay,
  frames: turns.map((turn, step) => ({ ...replay.frames[0], turn, step })),
})

it('starts each turn together and waits for the longer game', () => {
  const pairs = pairFrames(withTurns([1, 1, 1, 2]), withTurns([1, 2, 2, 3]))
  expect(pairs).toEqual([
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 1],
    [3, 2],
    // The first game is over.
    [3, 3],
  ])
})
