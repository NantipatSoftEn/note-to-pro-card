import { describe, expect, it } from 'vitest'
import { explainEffect, tagKind } from './effect-thai'

const flat = (effect: string) =>
  explainEffect(effect).map(
    ({ tags, lines }) =>
      `[${tags.join('|')}] ${lines.map((l) => (l.translated ? '' : '?') + l.text).join(' / ')}`
  )

it('tells the kinds of tags apart', () => {
  const kinds = (effect: string) =>
    explainEffect(effect).flatMap(({ tags }) => tags.map(tagKind))
  expect(kinds('[On Play] [Once Per Turn] Draw 1 card.')).toEqual([
    'timing',
    'timing',
  ])
  expect(kinds('[Blocker]\n[Rush: Character]')).toEqual(['keyword', 'keyword'])
  expect(kinds('[DON!! x2] [When Attacking] Draw 1 card.')).toEqual([
    'don',
    'timing',
  ])
  expect(kinds('[Counter] Draw 1 card.\n[Trigger] Draw 1 card.')).toEqual([
    'counter',
    'trigger',
  ])
})

describe('explainEffect', () => {
  it('explains a search effect with its timing', () => {
    expect(
      flat(
        '[On Play] Look at 5 cards from the top of your deck; reveal up to 1 "Straw Hat Crew" type Character card other than [Nami] and add it to your hand. Then, place the rest at the bottom of your deck in any order.'
      )
    ).toEqual([
      '[เมื่อลงสนาม] ดูการ์ดบนเด็ค 5 ใบ แล้วเปิดตัวละคร สูงสุด 1 ใบ (ประเภท Straw Hat Crew, ยกเว้น Nami) แล้วเอาขึ้นมือ / จากนั้นที่เหลือวางใต้เด็ค เรียงเองได้',
    ])
  })

  it('separates keywords, timings and triggers', () => {
    expect(
      flat(
        '[Blocker] (After your opponent declares an attack, you may rest this card to make it the new target of the attack.)[On Play] Draw 1 card.\n[Trigger] Play this card.'
      )
    ).toEqual([
      '[บล็อกเกอร์] นอนการ์ดนี้เพื่อรับการโจมตีแทนได้',
      '[เมื่อลงสนาม] จั่ว 1 ใบ',
      '[ทริกเกอร์จากไลฟ์] ลงการ์ดใบนี้ได้เลย',
    ])
  })

  it('keeps a tag inside a sentence as part of that sentence', () => {
    expect(
      flat(
        '[DON!! x2] This Character gains [Rush]. (This card can attack on the turn in which it is played.)'
      )
    ).toEqual(['[ติด DON!! 2 ใบ] ตัวละครนี้ ได้รัช'])
    expect(
      flat(
        "[Trigger] K.O. up to 1 of your opponent's [Blocker] Characters with a cost of 3 or less."
      )
    ).toEqual([
      '[ทริกเกอร์จากไลฟ์] K.O. ตัวละครของคู่แข่ง สูงสุด 1 ใบ (มีบล็อกเกอร์, คอสต์ 3 หรือต่ำกว่า)',
    ])
  })

  it('explains costs, conditions and durations', () => {
    expect(
      flat(
        '[Counter] Up to 1 of your Leader or Character cards gains +2000 power during this battle. Then, if you have 2 or less Life cards, that card gains an additional +2000 power.'
      )
    ).toEqual([
      '[ใช้ตอนเคาน์เตอร์] ลีดเดอร์หรือตัวละครของเรา สูงสุด 1 ใบ พลัง +2000 ในแบทเทิลนี้ / จากนั้นถ้าเรามีไลฟ์ 2 ใบหรือน้อยกว่า → การ์ดใบนั้น พลัง +2000',
    ])
    expect(
      flat(
        '[On Play] You may trash 1 card with a [Trigger] from your hand: Draw 3 cards.'
      )
    ).toEqual([
      '[เมื่อลงสนาม] เลือกจ่ายได้: ทิ้งการ์ด 1 ใบ (มีทริกเกอร์, จากมือเรา) ลงแทรช → จั่ว 3 ใบ',
    ])
  })

  it('reads a DON!! payment and a reduction printed without a minus sign', () => {
    expect(
      flat(
        "[Main] DON!! 1, You may trash 1 card from your hand: If your Leader has the {Navy} type and you have 6 or less cards in your hand, give up to 1 of your opponent's Characters 2000 power during this turn."
      )
    ).toEqual([
      '[ใช้ในเมนเฟส] จ่าย: คืน DON!! บนสนาม 1 ใบกลับเด็ค DON!! และทิ้งการ์ด 1 ใบ (จากมือเรา) ลงแทรช → ถ้าลีดเดอร์เราเป็นประเภท Navy และเรามีการ์ดบนมือ 6 ใบหรือน้อยกว่า → ลดพลังตัวละครของคู่แข่ง สูงสุด 1 ใบ ลง 2000 ในเทิร์นนี้',
    ])
  })

  it('tells card names from types in a list of choices', () => {
    expect(
      flat(
        '[On Play] Look at 5 cards from the top of your deck; reveal up to 1 [Dracule Mihawk] or "Thriller Bark Pirates" type card and add it to your hand.'
      )
    ).toEqual([
      '[เมื่อลงสนาม] ดูการ์ดบนเด็ค 5 ใบ แล้วเปิด Dracule Mihawk หรือการ์ด (ประเภท Thriller Bark Pirates) สูงสุด 1 ใบ แล้วเอาขึ้นมือ',
    ])
  })

  it('keeps a type with the choice it belongs to', () => {
    expect(
      flat(
        '[On Play] Play up to 1 "Neptunian" type Character card or [Megalo] with a cost of 5 or less from your hand.'
      )
    ).toEqual([
      '[เมื่อลงสนาม] ลงตัวละคร (ประเภท Neptunian) หรือ Megalo สูงสุด 1 ใบ (คอสต์ 5 หรือต่ำกว่า, จากมือเรา)',
    ])
  })

  it('does not translate part of a condition', () => {
    const effect =
      'If the moon is full and you have 2 or less Life cards, draw 1 card'
    expect(flat(effect)).toEqual([`[] ?${effect}`])
  })

  it('returns wording it does not know untranslated', () => {
    expect(
      flat("[On Play] Reveal your opponent's plans. Draw 1 card.")
    ).toEqual(["[เมื่อลงสนาม] ?Reveal your opponent's plans / จั่ว 1 ใบ"])
  })

  it('returns nothing for a card without an effect', () => {
    expect(explainEffect('')).toEqual([])
  })
})
