import { expect, it } from 'vitest'
import { cardIdFromFileName } from './photos'

it('cardIdFromFileName finds a known card number', () => {
  const known = (id: string) => ['OP01-016', 'P-001'].includes(id)
  expect(cardIdFromFileName('op01-016 nami.jpg', known)).toBe('OP01-016')
  expect(cardIdFromFileName('OP01_016.png', known)).toBe('OP01-016')
  expect(cardIdFromFileName('P-001.jpg', known)).toBe('P-001')
  expect(cardIdFromFileName('IMG_20261222.jpg', known)).toBeUndefined()
})
