import { describe, expect, it } from 'vitest'
import { knownTraits, thaiName, thaiTraits } from '.'

describe('thaiName', () => {
  it('ignores punctuation and joins the names on a shared card', () => {
    expect(thaiName('Shachi & Penguin')).toBe(
      `${thaiName('Shachi')} & ${thaiName('Penguin')}`
    )
    expect(thaiName('monkey d luffy')).toBe(thaiName('Monkey.D.Luffy'))
  })

  it('returns null for a name it does not know', () => {
    expect(thaiName('Nobody at All')).toBeNull()
    expect(thaiName('Shachi & Nobody at All')).toBeNull()
  })
})

describe('thaiTraits', () => {
  it('reads types with and without separators', () => {
    const thai = thaiTraits('Animal / Straw Hat Crew')
    expect(thai).toMatch(/^[^/]+ \/ [^/]+$/)
    expect(thaiTraits('Animal Straw Hat Crew')).toBe(thai)
  })

  it('returns null when no type is known', () => {
    expect(thaiTraits('')).toBeNull()
    expect(thaiTraits('?')).toBeNull()
  })
})

it('knownTraits splits types and spells each one way', () => {
  expect(knownTraits('Animal Straw Hat Crew')).toEqual([
    'Animal',
    'Straw Hat Crew',
  ])
  expect(knownTraits('New Giant Pirates')).toEqual(
    knownTraits('New Giant Pirate Crew')
  )
  expect(knownTraits('? / 1000')).toEqual([])
})
