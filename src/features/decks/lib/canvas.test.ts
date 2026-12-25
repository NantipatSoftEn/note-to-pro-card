import { afterEach, expect, it, vi } from 'vitest'
import { pageFont } from './canvas'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.style.fontFamily = ''
})

it('loads every weight, Thai and Latin, before a picture is drawn', async () => {
  document.body.style.fontFamily = 'Sarabun, sans-serif'
  const load = vi.spyOn(document.fonts, 'load').mockResolvedValue([])

  const font = await pageFont()

  expect(load.mock.calls).toEqual(
    [400, 600, 700].map((weight) => [
      `${weight} 16px Sarabun, sans-serif`,
      'กA',
    ])
  )
  expect(font(20, 700)).toBe('700 20px Sarabun, sans-serif')
})

it('still gives a font when the files can not be loaded', async () => {
  vi.spyOn(document.fonts, 'load').mockRejectedValue(new Error('offline'))

  await expect(pageFont()).resolves.toBeTypeOf('function')
})
