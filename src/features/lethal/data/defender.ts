import {
  type Cards,
  hasKeyword,
  isCounterEvent,
  powerEvent,
  powerOf,
} from './card-rules'
import { type Battle, type Game } from './game'
import { type Piece } from './puzzle'

/** What a card in the defender's hand can do in a battle. */
type Counter = {
  /** Counter value on the card. */
  value: number
  /** Power from an event, with what the event costs. */
  event: number
  cost: number
  discard: number
  leaderOnly: boolean
}

type Attacker = {
  power: number
  damage: number
  banish: boolean
  unblockable: boolean
  /** DON!! cards to pay first, for a Rush character still in the hand. */
  cost: number
}

/** The rest of the turn, reduced to what decides who wins it. */
type Outlook = {
  attackers: Attacker[]
  don: number
  /** How many Life cards are gone. */
  lost: number
  hand: number[]
  blockers: number
  foeDon: number
}

type Counters = { used: number[]; discarded: number[] }

/** Outlooks to look at in one search before it gives up. */
const SEARCH_LIMIT = 15_000

const attackerKey = (a: Attacker) =>
  `${a.power},${a.damage},${+a.banish},${+a.unblockable},${a.cost}`

const without = <T>(items: T[], index: number) =>
  items.filter((_, i) => i !== index)

/** Finds out whether the attacker can win the turn against any defence. */
class Search {
  private seen = new Map<string, boolean>()
  private left = SEARCH_LIMIT
  private leader: number
  private life: number[]
  private counters: Counter[]

  constructor(leader: number, life: number[], counters: Counter[]) {
    this.leader = leader
    this.life = life
    this.counters = counters
  }

  /** The least that lifts the defence by more than `gap`, in every way. */
  waysToCounter(
    hand: number[],
    foeDon: number,
    gap: number,
    onLeader = true
  ): Counters[] {
    const ways: Counters[] = []
    const kinds = [...new Set(hand)]
    const take = (from: number, used: number[], sum: number, don: number) => {
      if (sum > gap) {
        // Every card must be needed.
        const power = (kind: number) => this.boost(kind)
        if (used.some((kind) => sum - power(kind) > gap)) return
        const rest = [...hand]
        for (const kind of used) rest.splice(rest.indexOf(kind), 1)
        const discards = used.reduce(
          (total, kind) => total + this.counters[kind].discard,
          0
        )
        if (rest.length < discards) return
        rest.sort((a, b) => this.boost(a) - this.boost(b))
        ways.push({ used, discarded: rest.slice(0, discards) })
        return
      }
      for (let i = from; i < kinds.length; i++) {
        const kind = kinds[i]
        const { cost, leaderOnly } = this.counters[kind]
        if (this.boost(kind) <= 0 || cost > don || (leaderOnly && !onLeader))
          continue
        const copies = hand.filter((other) => other === kind).length
        if (used.filter((other) => other === kind).length >= copies) continue
        take(i, [...used, kind], sum + this.boost(kind), don - cost)
      }
    }
    take(0, [], 0, foeDon)
    const price = ({ used, discarded }: Counters) =>
      [...used, ...discarded].reduce(
        (total, kind) => total + this.boost(kind) + 100,
        0
      )
    return ways.sort((a, b) => price(a) - price(b))
  }

  boost(kind: number) {
    return this.counters[kind].event || this.counters[kind].value
  }

  afterDamage(outlook: Outlook, damage: number, banish: boolean): Outlook {
    const lost = Math.min(outlook.lost + damage, this.life.length)
    const taken = banish ? [] : this.life.slice(outlook.lost, lost)
    return { ...outlook, lost, hand: [...outlook.hand, ...taken] }
  }

  afterCounters(outlook: Outlook, { used, discarded }: Counters): Outlook {
    const hand = [...outlook.hand]
    let { foeDon } = outlook
    for (const kind of [...used, ...discarded])
      hand.splice(hand.indexOf(kind), 1)
    for (const kind of used) foeDon -= this.counters[kind].cost
    return { ...outlook, hand, foeDon }
  }

  attackerWins(outlook: Outlook): boolean {
    const { attackers, don, lost, blockers } = outlook
    // Each hit takes its damage, and one more hit has to land after the last.
    let life = this.life.length - lost
    let hits = 1
    for (const damage of attackers.map((a) => a.damage).sort((a, b) => b - a)) {
      if (life <= 0) break
      life -= damage
      hits++
    }
    const stopped = attackers.some((a) => a.unblockable) ? 0 : blockers
    if (life > 0 || attackers.length - stopped < hits) return false

    const key = [
      attackers.map(attackerKey).sort().join(';'),
      don,
      lost,
      [...outlook.hand].sort().join(),
      blockers,
      outlook.foeDon,
    ].join('|')
    const known = this.seen.get(key)
    if (known !== undefined) return known
    // Out of time: expect the worst.
    if (this.left-- <= 0) return true
    const wins = attackers.some((attacker, i) => {
      if (
        attackers.findIndex((a) => attackerKey(a) === attackerKey(attacker)) < i
      )
        return false
      const rest = without(attackers, i)
      for (let given = 0; given <= don - attacker.cost; given++) {
        const power = attacker.power + given * 1000
        if (power < this.leader) continue
        const next = {
          ...outlook,
          attackers: rest,
          don: don - attacker.cost - given,
        }
        if (!this.canAnswer(next, { ...attacker, power })) return true
      }
      return false
    })
    this.seen.set(key, wins)
    return wins
  }

  /** Whether some answer to a hit on the Leader still saves the turn. */
  private canAnswer(outlook: Outlook, attacker: Attacker): boolean {
    if (
      outlook.lost < this.life.length &&
      !this.attackerWins(
        this.afterDamage(outlook, attacker.damage, attacker.banish)
      )
    )
      return true
    if (
      outlook.blockers > 0 &&
      !attacker.unblockable &&
      !this.attackerWins({ ...outlook, blockers: outlook.blockers - 1 })
    )
      return true
    return this.waysToCounter(
      outlook.hand,
      outlook.foeDon,
      attacker.power - this.leader
    ).some((way) => !this.attackerWins(this.afterCounters(outlook, way)))
  }
}

export type Defence = { blocker?: string; used: string[]; discarded: string[] }

/**
 * Picks the answer to the attack that keeps the Leader alive for the turn. When
 * several do, it is the one that also holds against the most extra DON!! cards,
 * and then the one that costs the least.
 */
export function chooseDefence(
  game: Game,
  battle: Battle,
  cards: Cards,
  canBlock: boolean
): Defence {
  const { me, foe } = game
  const field = [...me.leader, ...me.characters]
  const attacker = field.find(({ id }) => id === battle.attacker)
  const onLeader = foe.leader[0]?.id === battle.target
  const target = [...foe.leader, ...foe.characters].find(
    ({ id }) => id === battle.target
  )
  const nothing: Defence = { used: [], discarded: [] }
  if (!attacker || !target || !foe.leader[0]) return nothing

  const asAttacker = (piece: Piece, cost = 0): Attacker => ({
    power: powerOf(piece, cards, 'me'),
    damage: hasKeyword(piece, cards, 'doubleAttack') ? 2 : 1,
    banish: hasKeyword(piece, cards, 'banish'),
    unblockable: hasKeyword(piece, cards, 'unblockable'),
    cost,
  })
  const counters: Counter[] = []
  const kinds = new Map<string, number>()
  const kindOf = (piece: Piece): number => {
    const card = cards.get(piece.cardId)
    const event = powerEvent(card)
    const counter: Counter = {
      value: isCounterEvent(card) ? 0 : (card?.counter ?? 0),
      event: event?.power ?? 0,
      cost: event ? (card?.cost ?? 0) : 0,
      discard: event?.discard ?? 0,
      leaderOnly: event?.leaderOnly ?? false,
    }
    const key = JSON.stringify(counter)
    if (!kinds.has(key)) kinds.set(key, counters.push(counter) - 1)
    return kinds.get(key)!
  }

  const blockers = foe.characters.filter(
    (piece) =>
      !piece.rested &&
      piece.id !== target.id &&
      hasKeyword(piece, cards, 'blocker')
  )
  const outlook: Outlook = {
    attackers: [
      ...field
        .filter(
          (piece) =>
            piece.id !== attacker.id &&
            !piece.rested &&
            (!piece.fresh || hasKeyword(piece, cards, 'rush'))
        )
        .map((piece) => asAttacker(piece)),
      ...me.hand
        .filter(
          (piece) =>
            cards.get(piece.cardId)?.type === 'Character' &&
            hasKeyword(piece, cards, 'rush')
        )
        .map((piece) => asAttacker(piece, cards.get(piece.cardId)?.cost ?? 0)),
    ],
    don: me.don,
    lost: 0,
    hand: foe.hand.map(kindOf),
    blockers: blockers.length,
    foeDon: foe.don,
  }
  const hit = asAttacker(attacker)
  const gap = hit.power - powerOf(target, cards, 'foe') - battle.boost
  if (gap < 0) return nothing

  const life = foe.life.map(kindOf)
  const newSearch = () =>
    new Search(powerOf(foe.leader[0], cards, 'foe'), life, counters)
  const search = newSearch()

  type Option = { defence: () => Defence; after: Outlook; lost?: boolean }
  const options: Option[] = [
    {
      defence: () => nothing,
      after: onLeader
        ? search.afterDamage(outlook, hit.damage, hit.banish)
        : {
            ...outlook,
          },
      lost: onLeader && foe.life.length === 0,
    },
  ]
  if (canBlock && blockers.length > 0 && !hit.unblockable) {
    const byPower = [...blockers].sort(
      (a, b) => powerOf(a, cards, 'foe') - powerOf(b, cards, 'foe')
    )
    // One that survives the battle, or else the weakest.
    const blocker =
      byPower.find((piece) => powerOf(piece, cards, 'foe') > hit.power) ??
      byPower[0]
    options.push({
      defence: () => ({ ...nothing, blocker: blocker.id }),
      after: { ...outlook, blockers: outlook.blockers - 1 },
    })
  }
  for (const way of search.waysToCounter(
    outlook.hand,
    outlook.foeDon,
    gap,
    onLeader
  ))
    options.push({
      defence: () => {
        const free = [...foe.hand]
        const pick = (kind: number) => {
          const index = free.findIndex((piece) => kindOf(piece) === kind)
          return free.splice(index, 1)[0].id
        }
        return {
          used: way.used.map(pick),
          discarded: way.discarded.map(pick),
        }
      },
      after: search.afterCounters(outlook, way),
    })

  const alive = options.filter((option) => !option.lost)
  for (let extra = 3; extra >= -me.don; extra--) {
    const round = newSearch()
    const saved = alive.find(
      ({ after }) => !round.attackerWins({ ...after, don: me.don + extra })
    )
    if (saved) return saved.defence()
  }
  // Nothing holds for the whole turn, so at least outlive this attack.
  return (alive[0] ?? options[0]).defence()
}
