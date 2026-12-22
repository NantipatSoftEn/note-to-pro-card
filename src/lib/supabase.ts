import { createClient } from '@supabase/supabase-js'

const PAGE_SIZE = 1000

function createCardsClient(url: string, key: string) {
  return createClient(url, key, { db: { schema: 'cards' } })
}
export type CardsClient = ReturnType<typeof createCardsClient>

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
/** Null when the site was built without Supabase settings. */
export const supabase = url && key ? createCardsClient(url, key) : null

type Page = PromiseLike<{ data: unknown[] | null; error: Error | null }>

/** Reads every row, because the server returns at most 1,000 at a time. */
export async function readAll<T>(
  readPage: (from: number, to: number) => Page
): Promise<T[]> {
  const rows: unknown[] = []
  for (;;) {
    const { data, error } = await readPage(
      rows.length,
      rows.length + PAGE_SIZE - 1
    )
    if (error) throw error
    rows.push(...(data ?? []))
    if (!data || data.length < PAGE_SIZE) return rows as T[]
  }
}
