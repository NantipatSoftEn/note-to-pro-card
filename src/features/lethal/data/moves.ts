import { type Game } from './game'
import { type Owner, type Side, type Zone, ZONES } from './puzzle'

/** Where a card can be, with the deck that the board only draws as a pile. */
export type Spot = { owner: Owner; zone: Zone | 'deck' }
export type CardMove = { id: string; from: Spot; to: Spot }

/** DON!! cards that change places on one side. */
export type DonMoves = {
  /** Went from the cost area to a card, one entry for each DON!!. */
  given: string[]
  /** Came back from a card to the cost area. */
  returned: string[]
  /** Came from the DON!! deck to the cost area, or went back when below 0. */
  drawn: number
}

type Sides = Pick<Game, Owner>

const OWNERS: Owner[] = ['me', 'foe']

function spotsOf(sides: Sides): Map<string, Spot> {
  const spots = new Map<string, Spot>()
  for (const owner of OWNERS)
    for (const zone of ZONES)
      for (const { id } of sides[owner][zone]) spots.set(id, { owner, zone })
  return spots
}

/**
 * The cards that change places from one moment to the next.
 *
 * `seen` keeps Life cards that were turned over and lie nowhere for a while,
 * so that they go on from the Life area and not from the deck.
 */
export function cardMoves(
  before: Sides,
  after: Sides,
  seen: Map<string, Spot>
): CardMove[] {
  const old = spotsOf(before)
  const now = spotsOf(after)
  const moves: CardMove[] = []
  for (const [id, to] of now) {
    const from = old.get(id) ??
      seen.get(id) ?? { owner: to.owner, zone: 'deck' as const }
    seen.delete(id)
    if (from.owner !== to.owner || from.zone !== to.zone)
      moves.push({ id, from, to })
  }
  for (const [id, from] of old) {
    if (now.has(id)) continue
    if (from.zone === 'life') seen.set(id, from)
    else moves.push({ id, from, to: { owner: from.owner, zone: 'deck' } })
  }
  return moves
}

const donOf = (side: Side) =>
  new Map([...side.leader, ...side.characters].map(({ id, don }) => [id, don]))
const sum = (numbers: Iterable<number>) =>
  [...numbers].reduce((total, number) => total + number, 0)

export function donMoves(before: Side, after: Side): DonMoves {
  const old = donOf(before)
  const now = donOf(after)
  const given: string[] = []
  const returned: string[] = []
  for (const id of new Set([...old.keys(), ...now.keys()])) {
    const by = (now.get(id) ?? 0) - (old.get(id) ?? 0)
    for (let i = 0; i < Math.abs(by); i++) (by > 0 ? given : returned).push(id)
  }
  const total = (side: Side, attached: Map<string, number>) =>
    side.don + side.restedDon + sum(attached.values())
  return { given, returned, drawn: total(after, now) - total(before, old) }
}
