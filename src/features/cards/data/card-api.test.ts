import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { idbDelete, idbSet } from '../lib/idb'
import { fetchCatalog } from './card-api'

const { readAll } = vi.hoisted(() => ({ readAll: vi.fn() }))
vi.mock('@/lib/supabase', () => ({ supabase: {}, readAll }))

const DAY = 24 * 60 * 60 * 1000
const rows = [{ id: 'OP01-001' }]

const clear = async () => {
  await idbDelete('card-sets', 'catalog')
  await idbDelete('card-sets', 'catalog-saved-at')
}
beforeEach(async () => {
  readAll.mockReset().mockResolvedValue(rows)
  await clear()
})
afterEach(clear)

it('reads the table once and then uses the saved copy', async () => {
  expect(await fetchCatalog()).toEqual(rows)
  expect(await fetchCatalog()).toEqual(rows)
  expect(readAll).toHaveBeenCalledTimes(1)
})

it('reads the table again after a day, or when the age is not known', async () => {
  await idbSet('card-sets', 'catalog', [{ id: 'old' }])
  expect(await fetchCatalog()).toEqual(rows)
  await idbSet('card-sets', 'catalog-saved-at', Date.now() - DAY - 1)
  await fetchCatalog()
  expect(readAll).toHaveBeenCalledTimes(2)
})

it('falls back to an old copy when the table cannot be read', async () => {
  await idbSet('card-sets', 'catalog', rows)
  readAll.mockRejectedValue(new Error('offline'))
  expect(await fetchCatalog()).toEqual(rows)
})
