import { describe, expect, it } from 'vitest'
import { type Card } from '@/features/cards/data/card'
import { powerOf } from '@/features/lethal/data/card-rules'
import {
  actionsBefore,
  actionText,
  cardName,
  playedActions,
} from './action-text'
import { readHar } from './read-har'
import { boardAt, turnsOf } from './replay'
import { replayPrompt } from './replay-prompt'
import { sampleHar, sampleMessages } from './sample'
import { turnStats } from './stats'

const card = (id: string, part: Partial<Card>) =>
  [
    id,
    {
      id,
      name: id,
      type: 'Character',
      colors: ['Red'],
      power: 5000,
      counter: 1000,
      cost: 1,
      life: null,
      attribute: '',
      traits: '',
      effect: '',
      ...part,
    } as Card,
  ] as const
const cards = new Map([
  card('XX01-001', { name: 'Luffy', type: 'Leader', counter: null }),
  card('XX01-002', { name: 'Zoro' }),
  card('XX01-003', { name: 'Usopp', counter: 2000 }),
  card('XX01-004', { name: 'Kaido', type: 'Leader', counter: null }),
])
const { replay, ...rest } = readHar(sampleHar())

describe('reading a HAR file', () => {
  it('finds the game, the names and the missing step', () => {
    expect(rest).toEqual({
      matchId: 'game-1',
      names: ['Me', 'Rival'],
      missing: 1,
    })
    expect(replay.frames.map(({ step }) => step)).toEqual([
      0, 1, 2, 3, 5, 6, 7, 8,
    ])
    expect(replay.decks[0].cards).toEqual({ 'XX01-002': 2, 'XX01-003': 1 })
    expect(replay.winner).toBe(1)
    expect(turnsOf(replay)).toBe(2)
  })

  it('keeps nothing of the sign-in', () => {
    expect(JSON.stringify(replay)).not.toContain('secret')
  })

  it('stores a zone that does not change only once', () => {
    const lives = replay.frames.map(({ sides }) => sides[0].zones[4])
    expect(new Set(lives).size).toBe(1)
  })

  it('says what is wrong with a file', () => {
    expect(() => readHar('hello')).toThrow('ไม่ใช่ไฟล์ HAR')
    expect(() => readHar(sampleHar([]))).toThrow('ไม่พบรีเพลย์')
    expect(() => readHar(sampleHar(sampleMessages.slice(0, 2)))).toThrow(
      'ยังไม่มีกระดาน'
    )
    expect(() => readHar(sampleHar([{ t: 'replay' }]))).toThrow('รูปแบบ')
  })
})

describe('a moment', () => {
  it('shows the power of the game, on our side and theirs', () => {
    const shown = (seat: 0 | 1, index: number) => {
      const sides = boardAt(
        { ...replay, seat },
        replay.frames[index],
        cards,
        true
      )
      const owner = seat === 0 ? 'me' : 'foe'
      return powerOf(sides[owner].leader[0], cards, owner)
    }
    expect([shown(0, 0), shown(0, 3)]).toEqual([5000, 6000])
    expect([shown(1, 0), shown(1, 3)]).toEqual([5000, 6000])
  })

  it('hides the hand of the opponent and all Life cards', () => {
    const { me, foe } = boardAt(replay, replay.frames[0], cards, false)
    expect(me.hand[0].cardId).toBe('XX01-002')
    expect([foe.hand, me.life, foe.life].map(([one]) => one.cardId)).toEqual([
      '',
      '',
      '',
    ])
  })

  it('marks the cards that fight until the battle ends', () => {
    expect(replay.frames[4].fight).toEqual(['p0-leader', 'p1-leader'])
    expect(replay.frames[6].fight).toBeUndefined()
  })

  it('tells what was done, also over a missing step', () => {
    const text = (index: number) =>
      actionsBefore(replay, index).map((action) =>
        actionText(action, cardName(cards))
      )
    expect(text(2)).toEqual(['ลงตัวละคร Zoro'])
    expect(text(4)[0]).toBe('Luffy ตี Kaido')
    expect(text(5)).toEqual(['เคาน์เตอร์ด้วย Usopp'])
    expect(text(6)).toEqual(['ผลการตี 6000 ต่อ 7000 ตีไม่เข้า'])
  })

  it('tells DON!! cards given one by one, a cost and a K.O. at once', () => {
    const base = { player: 0, turn: 1 } as const
    const don = { ...base, type: 'giveDon', target: 'XX01-001' }
    const texts = playedActions(
      {
        ...replay,
        actions: [
          don,
          don,
          { ...don, target: 'XX01-002' },
          {
            ...base,
            type: 'activateAbility',
            cards: ['XX01-001', 'XX01-003'],
            ko: ['XX01-002'],
          },
        ],
      },
      () => true
    ).map(({ action }) => actionText(action, cardName(cards)))
    expect(texts).toEqual([
      'ติด DON!! 2 ใบให้ Luffy',
      'ติด DON!! 1 ใบให้ Zoro',
      'ใช้ความสามารถของ Luffy โดยจ่าย Usopp KO Zoro',
    ])
  })
})

it('counts each turn', () => {
  expect(turnStats(replay, cards)[0]).toEqual({
    turn: 1,
    owner: 'me',
    life: { me: 1, foe: 1 },
    hand: { me: 0, foe: 0 },
    donUsed: 1,
    donTotal: 1,
    attacks: 1,
    counter: 2000,
    counterEvents: 0,
  })
})

it('writes the game for an AI without names of people', () => {
  const text = replayPrompt(replay, { 1: 'ควรตีก่อน' }, cards)
  expect(text).toContain('2x XX01-002 Zoro')
  expect(text).toContain('- ฉัน: XX01-001 ตี XX01-004')
  expect(text).toContain('โน้ตของฉัน: ควรตีก่อน')
  expect(text).toContain('ผล: ฉันแพ้')
  expect(text).not.toContain('Rival')
})
