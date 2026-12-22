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
