import { idbGet, idbSet } from '../lib/idb'
import { type ApiCard, type Card, toCard, uniqueCards } from './card'

/**
 * Card data comes from optcgapi.com, a free community API. The path is proxied
 * by Vite in development and by Netlify in production (see vite.config.ts and
 * netlify.toml), so the browser never makes a cross-origin request.
 */
const API_URL = import.meta.env.VITE_CARD_API_URL ?? '/optcg-api'

// The API asks callers to keep traffic low, and card text rarely changes.
const CACHE_MS = 7 * 24 * 60 * 60 * 1000

type CachedSet = { savedAt: number; cards: Card[] }

async function getList<T>(path: string): Promise<T[]> {
  const response = await fetch(`${API_URL}/${path}/`)
  if (!response.ok) throw new Error(`Card API answered ${response.status}`)
  const data: unknown = await response.json()
  if (!Array.isArray(data)) throw new Error('Unexpected card API response')
  return data as T[]
}

/** Card sources in order of preference when a card number is in several. */
export const STARTER_DECKS = 'allSTCards'
export const PROMOS = 'allPromos'

export async function fetchSetIds(): Promise<string[]> {
  const sets = await getList<{ set_id: string }>('allSets')
  return sets.map((set) => set.set_id)
}

export async function fetchCards(source: string): Promise<Card[]> {
  const cached = await idbGet<CachedSet>('card-sets', source).catch(
    () => undefined
  )
  if (cached && Date.now() - cached.savedAt < CACHE_MS) return cached.cards

  const path =
    source === STARTER_DECKS || source === PROMOS ? source : `sets/${source}`
  try {
    const data = await getList<ApiCard>(path)
    const cards = uniqueCards(
      data.map(toCard).filter((card): card is Card => card !== null)
    )
    const entry: CachedSet = { savedAt: Date.now(), cards }
    await idbSet('card-sets', source, entry).catch(() => undefined)
    return cards
  } catch (error) {
    // Old card data is still useful when the API is down.
    if (cached) return cached.cards
    throw error
  }
}
