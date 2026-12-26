import { readAll, supabase } from '@/lib/supabase'
import { idbGet, idbSet } from '../lib/idb'
import { type CatalogRow } from './card'

/**
 * English effect text by card number. It ships with the site, so effects never
 * depend on another site. `scripts/update-effects.mjs` refreshes the file.
 */
export const fetchEffects = async (): Promise<Record<string, string>> =>
  (await import('./effects.json')).default

const CATALOG_COLUMNS =
  'id,name,type,colors,cost,power,counter,life,attribute,traits,rarity,set_id,set_name,image_url,image_full_url,release_date'
const CATALOG_KEY = 'catalog'
const SAVED_AT_KEY = 'catalog-saved-at'
/** The table changes only when cards are added, so a day-old copy will do. */
const MAX_AGE = 24 * 60 * 60 * 1000

const readSaved = <T>(key: string) =>
  idbGet<T>('card-sets', key).catch(() => undefined)

/** Every card in the catalog, read from the table at most once a day. */
export async function fetchCatalog(): Promise<CatalogRow[]> {
  const client = supabase
  if (!client) throw new Error('Supabase is not configured')
  const saved = await readSaved<CatalogRow[]>(CATALOG_KEY)
  const age = Date.now() - ((await readSaved<number>(SAVED_AT_KEY)) ?? 0)
  if (saved?.length && age >= 0 && age < MAX_AGE) return saved
  try {
    const rows = await readAll<CatalogRow>((from, to) =>
      client.from('catalog').select(CATALOG_COLUMNS).order('id').range(from, to)
    )
    // The time goes last, so that it never vouches for rows that failed to save.
    await idbSet('card-sets', CATALOG_KEY, rows)
      .then(() => idbSet('card-sets', SAVED_AT_KEY, Date.now()))
      .catch(() => undefined)
    return rows
  } catch (error) {
    if (saved) return saved
    throw error
  }
}
