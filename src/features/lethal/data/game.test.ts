import { describe, expect, it } from 'vitest'
import { type Card } from '@/features/cards/data/card'
import effects from '@/features/cards/data/effects.json'
import { hasKeyword, powerEvent } from './card-rules'
import {
  addCounters,
  answerAttack,
  canAttack,
  closeTrigger,
  declareAttack,
  endTurn,
  eventsByHand,
  type Game,
  giveDon,
  playCard,
  playFoeEvent,
  playProblem,
  resolveBattle,
  startGame,
  targetsOf,
} from './game'
import {
  fromShareCode,
  newPiece,
  newPuzzle,
  type Piece,
  puzzleSchema,
  type Side,
  toShareCode,
} from './puzzle'

const card = (id: string, part: Partial<Card> = {}): Card => ({
  id,
  name: id,
  type: 'Character',
  colors: ['Red'],
  cost: 1,
  power: 5000,
  counter: null,
  life: null,
  attribute: '',
  traits: '',
  rarity: 'C',
  setId: 'X',
  setName: '',
  effect: '',
  ...part,
})
const POWER =
  'Up to 1 of your Leader or Character cards gains +4000 power during this battle.'
const cards = new Map(
  [
    card('leader', { type: 'Leader' }),
    card('five'),
    card('six', { power: 6000 }),
    card('double', {
      power: 6000,
      effect: '[Double Attack] (This card deals 2 damage.)',
    }),
    card('rush', { cost: 3, effect: '[Rush] (This card can attack.)' }),
    card('blocker', { power: 1000, effect: '[Blocker] (Rest it.)' }),
    card('c1', { counter: 1000 }),
    card('c2', { counter: 2000 }),
    card('event', { type: 'Event', power: null, effect: `[Counter] ${POWER}` }),
    card('odd', {
      type: 'Event',
      power: null,
      effect: "[Counter] K.O. up to 1 of your opponent's Characters.",
    }),
    card('trigger', { effect: '[Trigger] Draw 1 card.' }),
  ].map((item) => [item.id, item])
)

type Setup = Partial<Record<keyof Side, (string | Partial<Piece>)[] | number>>
/** Pieces take their card number as id, with a number for later copies. */
function side(name: string, setup: Setup): Side {
  const counts = new Map<string, number>()
  const base = {
    ...newPuzzle('').me,
    don: 0,
    leader: [newPiece('leader', { id: `${name}-leader` })],
  }
  for (const [zone, value] of Object.entries(setup)) {
    if (typeof value === 'number') Object.assign(base, { [zone]: value })
    else
      Object.assign(base, {
        [zone]: value.map((item) => {
          const part = typeof item === 'string' ? { cardId: item } : item
          const count = (counts.get(part.cardId!) ?? 0) + 1
          counts.set(part.cardId!, count)
          return newPiece(part.cardId!, {
            id: `${name}-${part.cardId}${count > 1 ? count : ''}`,
            ...part,
          })
        }),
      })
  }
  return base
}
const game = (me: Setup, foe: Setup): Game =>
  startGame({ me: side('me', me), foe: side('foe', foe) })
const attack = (state: Game, from: string, to = 'foe-leader') =>
  answerAttack(declareAttack(state, from, to, cards), cards)
const fight = (state: Game, from: string, to?: string) =>
  resolveBattle(attack(state, from, to), cards)

describe('attacks', () => {
  it('wins only with damage at 0 life, not with the second damage', () => {
    let state = fight(
      game({ characters: ['double'] }, { life: ['five'] }),
      'me-double'
    )
    expect(state.foe.life).toHaveLength(0)
    expect(state.result).toBeNull()
    state = fight(state, 'me-leader')
    expect(state.result).toBe('won')
  })

  it('lets a card attack once, and a new one only with Rush', () => {
    const state = game(
      { characters: [{ cardId: 'five', fresh: true }], hand: ['rush'], don: 4 },
      { life: ['five', 'five'] }
    )
    expect(canAttack(state, 'me-five', cards)).toBe(false)
    const played = playCard(state, 'me-rush', cards)
    expect(played.me).toMatchObject({ don: 1, restedDon: 3 })
    expect(canAttack(played, 'me-rush', cards)).toBe(true)
    expect(canAttack(fight(played, 'me-rush'), 'me-rush', cards)).toBe(false)
    expect(
      playProblem({ ...state, me: { ...state.me, don: 2 } }, 'me-rush', cards)
    ).toBe('DON!! ไม่พอ')
  })

  it('reaches the Leader and rested Characters, which it K.O.s', () => {
    const state = game(
      { characters: ['six'] },
      { characters: [{ cardId: 'five', rested: true }, 'c1'], life: ['five'] }
    )
    expect(targetsOf(state, 'me-six', cards)).toEqual([
      'foe-leader',
      'foe-five',
    ])
    const after = fight(state, 'me-six', 'foe-five')
    expect(after.foe.characters.map(({ id }) => id)).toEqual(['foe-c1'])
    expect(after.foe.trash).toHaveLength(1)
  })

  it('adds 1000 for each given DON!! card', () => {
    const state = giveDon(
      game({ don: 1 }, { life: ['five'] }),
      'me-leader',
      cards
    )
    expect(state.me.don).toBe(0)
    expect(
      declareAttack(state, 'me-leader', 'foe-leader', cards).log.at(-1)
    ).toContain('(6000)')
  })

  it('stops at a Trigger and goes on with the rest of the damage', () => {
    let state = fight(
      game({ characters: ['double'] }, { life: ['trigger', 'five', 'five'] }),
      'me-double'
    )
    expect(state.battle).toMatchObject({ step: 'trigger', damage: 1 })
    state = closeTrigger(state, true, cards)
    expect(state.battle).toBeNull()
    expect(state.foe.life).toHaveLength(1)
    expect(state.foe.trash.map(({ cardId }) => cardId)).toEqual(['trigger'])
  })

  it('fails when the turn ends', () => {
    expect(endTurn(game({}, {})).result).toBe('failed')
  })
})

describe('the defender', () => {
  it('takes a hit that it can afford and keeps its cards', () => {
    const state = attack(
      game({}, { life: ['five', 'five'], hand: ['c2'] }),
      'me-leader'
    )
    expect(state.battle?.used).toEqual([])
  })

  it('uses the smallest counter that is enough at 0 life', () => {
    const state = attack(
      game({ characters: ['six'] }, { hand: ['c1', 'c2', 'c2'] }),
      'me-leader'
    )
    expect(state.battle?.used.map(({ cardId }) => cardId)).toEqual(['c1'])
    expect(resolveBattle(state, cards).result).toBeNull()
  })

  it('keeps the blocker for the attack that no counter can stop', () => {
    const start = game(
      { characters: [{ cardId: 'five', power: 20000 }] },
      { characters: ['blocker'], hand: ['c1'] }
    )
    let state = attack(start, 'me-leader')
    expect(state.battle).toMatchObject({ target: 'foe-leader', boost: 1000 })
    state = attack(resolveBattle(state, cards), 'me-five')
    expect(state.battle?.target).toBe('foe-blocker')
    state = resolveBattle(state, cards)
    expect(state.result).toBeNull()
    expect(state.foe.characters).toEqual([])
  })

  it('cannot block an attacker made Unblockable', () => {
    const state = game(
      { characters: [{ cardId: 'five', keywords: { unblockable: true } }] },
      { characters: ['blocker'] }
    )
    expect(fight(state, 'me-five').result).toBe('won')
  })

  it('pays for a power event and leaves other events to the player', () => {
    const setup: Setup = { hand: ['event', 'odd'], don: 1 }
    let state = attack(game({}, setup), 'me-leader')
    expect(state.battle?.step).toBe('events')
    expect(eventsByHand(state, cards).map(({ cardId }) => cardId)).toEqual([
      'odd',
    ])
    const other = playFoeEvent(state, 'foe-odd', cards)
    expect(other.foe).toMatchObject({ don: 0, restedDon: 1 })
    state = addCounters(state, cards)
    expect(state.battle).toMatchObject({ step: 'countered', boost: 4000 })
    expect(state.foe.don).toBe(0)
  })

  it('answers a full board quickly', () => {
    const start = game(
      { characters: ['five', 'six', 'double', 'rush', 'c1'], don: 10 },
      {
        characters: ['blocker', 'blocker'],
        life: ['c1', 'five', 'c2', 'event', 'c1'],
        hand: [
          'c1',
          'c1',
          'c1',
          'c2',
          'c2',
          'c2',
          'event',
          'event',
          'five',
          'c1',
        ],
        don: 5,
      }
    )
    const before = performance.now()
    attack(start, 'me-six')
    expect(performance.now() - before).toBeLessThan(3000)
  })
})

describe('card text', () => {
  const real = (id: string) => ({
    piece: newPiece(id),
    cards: new Map([
      [id, card(id, { effect: (effects as Record<string, string>)[id] })],
    ]),
  })
  it('gives only the keywords that the card has without a condition', () => {
    const rush = real('EB01-003')
    expect(hasKeyword(rush.piece, rush.cards, 'rush')).toBe(true)
    const text = (effect: string, don = 0) =>
      hasKeyword(
        newPiece('x', { don }),
        new Map([['x', card('x', { effect })]]),
        'rush'
      )
    expect(
      text(
        '[On Play] Up to 1 of your Characters gains [Rush] during this turn.'
      )
    ).toBe(false)
    expect(
      text('[DON!! x2] This Character gains [Rush]. (This card can attack.)', 1)
    ).toBe(false)
    expect(
      text('[DON!! x2] This Character gains [Rush]. (This card can attack.)', 2)
    ).toBe(true)
  })

  it('reads the events that simply add power', () => {
    const event = (id: string) =>
      powerEvent(
        card(id, {
          type: 'Event',
          effect: (effects as Record<string, string>)[id],
        })
      )
    expect(event('OP01-026')).toMatchObject({
      power: 4000,
      more: true,
      discard: 0,
    })
    expect(event('OP03-118')).toMatchObject({ power: 5000, more: false })
    expect(event('EB03-038')).toMatchObject({ power: 3000, leaderOnly: true })
    expect(event('OP02-068')).toMatchObject({ power: 3000, discard: 1 })
    expect(event('EB03-011')).toBeNull()
  })
})

describe('share link', () => {
  it('brings the cards over without the answer', () => {
    const puzzle = {
      ...newPuzzle('ปิดเกม 🔥'),
      me: side('me', { characters: [{ cardId: 'six', don: 2 }], don: 3 }),
      foe: side('foe', { life: ['', 'c1'], hand: ['c2'] }),
      solution: ['ลับ'],
    }
    const opened = fromShareCode(toShareCode(puzzle))!
    expect(opened.name).toBe('ปิดเกม 🔥')
    expect(opened.solution).toEqual([])
    expect(opened.me.characters[0]).toMatchObject({ cardId: 'six', don: 2 })
    expect(opened.foe.life.map(({ cardId }) => cardId)).toEqual(['', 'c1'])
    expect(puzzleSchema.safeParse(opened).success).toBe(true)
    expect(fromShareCode('broken')).toBeNull()
  })
})
