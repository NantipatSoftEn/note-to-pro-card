import { describe, expect, it } from 'vitest'
import { explainEffect } from './effect-thai'

const flat = (effect: string) =>
  explainEffect(effect).map(
    ({ tags, lines }) =>
      `[${tags.join('|')}] ${lines.map((l) => (l.translated ? '' : '?') + l.text).join(' / ')}`
  )

describe('explainEffect', () => {
  it('explains a search effect with its timing', () => {
    expect(
      flat(
        '[On Play] Look at 5 cards from the top of your deck; reveal up to 1 "Straw Hat Crew" type Character card other than [Nami] and add it to your hand. Then, place the rest at the bottom of your deck in any order.'
      )
    ).toEqual([
      '[เมื่อลงสนาม] ดูการ์ดบนเด็ค 5 ใบ แล้วเปิดตัวละคร ประเภท Straw Hat Crew ที่ไม่ใช่ Nami ไม่เกิน 1 ใบ แล้วเอาขึ้นมือ / จากนั้นที่เหลือวางใต้เด็ค เรียงเองได้',
    ])
  })

  it('separates keywords, timings and triggers', () => {
    expect(
      flat(
        '[Blocker] (After your opponent declares an attack, you may rest this card to make it the new target of the attack.)[On Play] Draw 1 card.\n[Trigger] Play this card.'
      )
    ).toEqual([
      '[] บล็อกเกอร์: นอนการ์ดนี้เพื่อรับการโจมตีแทนได้',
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
      '[ทริกเกอร์จากไลฟ์] K.O. ตัวละครของคู่แข่ง ที่มีบล็อกเกอร์ คอสต์ ไม่เกิน 3 ไม่เกิน 1 ใบ',
    ])
  })

  it('explains costs, conditions and durations', () => {
    expect(
      flat(
        '[Counter] Up to 1 of your Leader or Character cards gains +2000 power during this battle. Then, if you have 2 or less Life cards, that card gains an additional +2000 power.'
      )
    ).toEqual([
      '[ใช้ตอนเคาน์เตอร์] ลีดเดอร์หรือตัวละครของเรา ไม่เกิน 1 ใบ พลัง +2000 ในแบทเทิลนี้ / จากนั้นถ้าเรามีไลฟ์ ไม่เกิน 2 ใบ → การ์ดใบนั้น พลัง +2000',
    ])
    expect(
      flat(
        '[On Play] You may trash 1 card with a [Trigger] from your hand: Draw 3 cards.'
      )
    ).toEqual([
      '[เมื่อลงสนาม] เลือกจ่ายได้: ทิ้งการ์ด ที่มีทริกเกอร์ จากมือเรา 1 ใบ ลงแทรช → จั่ว 3 ใบ',
    ])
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
