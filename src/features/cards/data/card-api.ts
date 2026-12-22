import { readAll, supabase } from '@/lib/supabase'
import { idbGet, idbSet } from '../lib/idb'
import {
  type ApiCard,
  type Card,
  type CatalogRow,
  toCard,
  uniqueCards,
} from './card'

/** A free community API that allows requests from any site. */
const API_URL = 'https://optcgapi.com/api'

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

const CATALOG_COLUMNS =
  'id,name,type,colors,cost,power,counter,life,attribute,traits,rarity,set_id,set_name,image_url,image_full_url,release_date'
const CATALOG_KEY = 'catalog'

/** Every card in the catalog table, or the last copy when it can't be read. */
export async function fetchCatalog(): Promise<CatalogRow[]> {
  const client = supabase
  if (!client) throw new Error('Supabase is not configured')
  try {
    const rows = await readAll<CatalogRow>((from, to) =>
      client.from('catalog').select(CATALOG_COLUMNS).order('id').range(from, to)
    )
    await idbSet('card-sets', CATALOG_KEY, rows).catch(() => undefined)
    return rows
  } catch (error) {
    const saved = await idbGet<CatalogRow[]>('card-sets', CATALOG_KEY).catch(
      () => undefined
    )
    if (saved) return saved
    throw error
  }
}
