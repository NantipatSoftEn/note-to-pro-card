import { create } from 'zustand'
import { type BoardClip } from '../data/combos'

/** What was copied last, kept while the page is open, for every board. */
export const useBoardClip = create<{
  clip: BoardClip | null
  setClip: (clip: BoardClip) => void
}>()((set) => ({
  clip: null,
  setClip: (clip) => set({ clip }),
}))
