import { useEffect, useRef, useState } from 'react'

/** Fields where the arrow keys already do something. */
const usesArrows = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.closest('input, textarea, select, [role=tab], [role=dialog]') !== null

/** Fields and buttons where the space bar already does something. */
const usesSpace = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.closest('input, textarea, select, button, a, [role=dialog]') !== null

/**
 * Moves through moments by hand, by key or like a film.
 * `turnAt` has the turn of each moment, and `hold` how long one stays.
 */
export function usePlayer(turnAt: number[], hold: (index: number) => number) {
  const [index, setIndex] = useState(0)
  const [wantsPlay, setWantsPlay] = useState(false)
  const [speed, setSpeed] = useState(1)
  const last = turnAt.length - 1
  const isPlaying = wantsPlay && index < last
  const turn = turnAt[index]
  const wait = hold(index) / speed

  const goTo = (next: number) => setIndex(Math.min(Math.max(next, 0), last))
  const firstOf = (wanted: number) => turnAt.indexOf(wanted)
  const turns = [...new Set(turnAt)]
  const at = turns.indexOf(turn)
  const previousTurn = () =>
    // From inside a turn, its own start comes first.
    goTo(firstOf(index > firstOf(turn) ? turn : (turns[at - 1] ?? turn)))
  const nextTurn = () =>
    goTo(at < turns.length - 1 ? firstOf(turns[at + 1]) : last)
  const togglePlay = () => {
    // The end has nothing left to play, so it starts over.
    if (index === last) goTo(0)
    setWantsPlay(!isPlaying)
  }

  useEffect(() => {
    if (!isPlaying) return
    const timer = setTimeout(() => {
      setIndex(index + 1)
      // Going back from the end does not start the game again.
      if (index + 1 === last) setWantsPlay(false)
    }, wait)
    return () => clearTimeout(timer)
  }, [isPlaying, index, last, wait])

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

  return {
    index,
    last,
    turn,
    isPlaying,
    speed,
    setSpeed,
    goTo,
    firstOf,
    previousTurn,
    nextTurn,
    togglePlay,
    stop: () => setWantsPlay(false),
  }
}
