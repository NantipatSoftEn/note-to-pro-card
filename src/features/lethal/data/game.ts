import {
  type Cards,
  hasKeyword,
  hasTrigger,
  isCounterEvent,
  powerEvent,
  powerOf,
} from './card-rules'
import { chooseDefence } from './defender'
import {
  type Keyword,
  MAX_DON,
  newPiece,
  type Owner,
  ownerLabel,
  type Piece,
  type Puzzle,
  type Side,
  type Zone,
  ZONE_LIMIT,
  zoneLabel,
  ZONES,
} from './puzzle'

export type Battle = {
  /** Ids of the pieces that fight. The target changes with a block. */
  attacker: string
  target: string
  /**
   * declared: the player can still use attack effects.
   * events: the defender holds counter events that the player carries out.
   * countered: the answer is on the table, before the powers are compared.
   * trigger: a Life card with a Trigger was turned over.
   */
  step: 'declared' | 'events' | 'countered' | 'trigger'
  /** Power that the counters add to the target for this battle. */
  boost: number
  /** Cards the defender used in this battle. */
  used: Piece[]
  /** Damage that is still to be dealt. */
  damage: number
  revealed?: Piece
}

export type Game = {
  me: Side
  foe: Side
  battle: Battle | null
  result: 'won' | 'failed' | null
  log: string[]
}

export type Place = { owner: Owner; zone: Zone; piece: Piece }

const OWNERS: Owner[] = ['me', 'foe']
const FIELD: Zone[] = ['leader', 'characters', 'stage']

export const startGame = ({ me, foe }: Pick<Puzzle, Owner>): Game =>
  structuredClone({ me, foe, battle: null, result: null, log: [] })

export function findPiece(
  sides: Pick<Game, Owner>,
  id: string | null | undefined
): Place | undefined {
  if (!id) return undefined
  for (const owner of OWNERS)
    for (const zone of ZONES) {
      const piece = sides[owner][zone].find((item) => item.id === id)
      if (piece) return { owner, zone, piece }
    }
  return undefined
}

/** The cards that lie over each other with this one, or none. */
export const pileOf = (
  sides: Pick<Game, Owner>,
  { owner, zone }: Place
): Piece[] => (zone === 'life' || zone === 'trash' ? sides[owner][zone] : [])

export const pieceName = (piece: Piece, cards: Cards) =>
  piece.cardId
    ? (cards.get(piece.cardId)?.name ?? piece.cardId)
    : 'การ์ดไม่ระบุ'

function change<T extends Pick<Game, Owner>>(
  state: T,
  edit: (draft: T) => void
) {
  const draft = structuredClone(state)
  edit(draft)
  return draft
}

const clampDon = (value: number) => Math.min(Math.max(value, 0), MAX_DON)

/** Takes a piece from where it is. Its DON!! cards go back rested. */
function takeOut(sides: Pick<Game, Owner>, id: string): Piece | undefined {
  const place = findPiece(sides, id)
  if (!place) return undefined
  const side = sides[place.owner]
  side[place.zone] = side[place.zone].filter((item) => item.id !== id)
  side.restedDon = clampDon(side.restedDon + place.piece.don)
  return place.piece
}

/** The same card without anything that happened to it on the field. */
const reset = (piece: Piece): Piece => ({
  ...newPiece(piece.cardId),
  id: piece.id,
})

// Changes by hand. They work on a puzzle as well as on a game.

export const setPiece = <T extends Pick<Game, Owner>>(
  sides: T,
  id: string,
  part: Partial<Omit<Piece, 'id' | 'cardId'>>
): T =>
  change(sides, (draft) => {
    const place = findPiece(draft, id)
    if (place) Object.assign(place.piece, part)
  })

export const movePiece = <T extends Pick<Game, Owner>>(
  sides: T,
  id: string,
  owner: Owner,
  zone: Zone
): T =>
  change(sides, (draft) => {
    if (draft[owner][zone].length >= ZONE_LIMIT[zone]) return
    const piece = takeOut(draft, id)
    if (!piece) return
    // The top of the Life cards is the first one.
    if (zone === 'life') draft[owner].life.unshift(reset(piece))
    else draft[owner][zone].push(reset(piece))
  })

export const removePiece = <T extends Pick<Game, Owner>>(
  sides: T,
  id: string
): T => change(sides, (draft) => void takeOut(draft, id))

export const addPiece = <T extends Pick<Game, Owner>>(
  sides: T,
  cardId: string,
  owner: Owner,
  zone: Zone
): T =>
  change(sides, (draft) => {
    const side = draft[owner]
    // A new Leader or Stage takes the place of the old one.
    if (ZONE_LIMIT[zone] === 1)
      for (const { id } of side[zone]) takeOut(draft, id)
    if (side[zone].length < ZONE_LIMIT[zone]) side[zone].push(newPiece(cardId))
  })

export const setDon = <T extends Pick<Game, Owner>>(
  sides: T,
  owner: Owner,
  part: Partial<Pick<Side, 'don' | 'restedDon'>>
): T =>
  change(sides, (draft) => {
    const side = draft[owner]
    side.don = clampDon(part.don ?? side.don)
    side.restedDon = clampDon(part.restedDon ?? side.restedDon)
  })

export const addLog = (game: Game, line: string): Game => ({
  ...game,
  log: [...game.log, line],
})

// The player's own moves.

const isFree = (game: Game) => !game.battle && !game.result

export function canAttack(game: Game, id: string, cards: Cards): boolean {
  const place = findPiece(game, id)
  if (!isFree(game) || place?.owner !== 'me' || place.piece.rested) return false
  if (place.zone === 'leader') return true
  return (
    place.zone === 'characters' &&
    (!place.piece.fresh ||
      hasKeyword(place.piece, cards, 'rush') ||
      hasKeyword(place.piece, cards, 'rushCharacter'))
  )
}

/** Ids of what the piece can attack now. */
export function targetsOf(game: Game, id: string, cards: Cards): string[] {
  if (!canAttack(game, id, cards)) return []
  const { piece } = findPiece(game, id)!
  const { leader, characters } = game.foe
  return [
    ...(piece.fresh && !hasKeyword(piece, cards, 'rush') ? [] : leader),
    ...characters.filter(({ rested }) => rested),
  ].map((target) => target.id)
}

export const canGiveDon = (game: Game, id: string) => {
  const place = findPiece(game, id)
  return (
    isFree(game) &&
    game.me.don > 0 &&
    place?.owner === 'me' &&
    (place.zone === 'leader' || place.zone === 'characters')
  )
}

export function giveDon(game: Game, id: string, cards: Cards): Game {
  if (!canGiveDon(game, id)) return game
  return change(game, (draft) => {
    const { piece } = findPiece(draft, id)!
    draft.me.don--
    piece.don++
    draft.log.push(
      `ติด DON!! ให้ ${pieceName(piece, cards)} (พลัง ${powerOf(piece, cards, 'me')})`
    )
  })
}

/** Why a card in the hand cannot be played, or null when it can. */
export function playProblem(
  game: Game,
  id: string,
  cards: Cards
): string | null {
  const place = findPiece(game, id)
  const card = place && cards.get(place.piece.cardId)
  if (!isFree(game) || place?.owner !== 'me' || place.zone !== 'hand' || !card)
    return 'ตอนนี้ยังลงการ์ดนี้ไม่ได้'
  if (card.type === 'Event' && !card.effect?.includes('[Main]'))
    return 'อีเวนต์นี้ใช้ในเทิร์นของเราไม่ได้'
  if ((card.cost ?? 0) > game.me.don) return 'DON!! ไม่พอ'
  if (
    card.type === 'Character' &&
    game.me.characters.length >= ZONE_LIMIT.characters
  )
    return 'ตัวละครเต็ม 5 ใบแล้ว ย้ายออกก่อน 1 ใบ'
  return null
}

export function playCard(game: Game, id: string, cards: Cards): Game {
  if (playProblem(game, id, cards)) return game
  return change(game, (draft) => {
    const { me } = draft
    const piece = reset(takeOut(draft, id)!)
    const card = cards.get(piece.cardId)!
    const cost = card.cost ?? 0
    me.don -= cost
    me.restedDon = clampDon(me.restedDon + cost)
    if (card.type === 'Character') me.characters.push({ ...piece, fresh: true })
    else if (card.type === 'Stage') {
      me.trash.push(...me.stage.map(reset))
      me.stage = [piece]
    } else me.trash.push(piece)
    draft.log.push(
      `${card.type === 'Event' ? 'ใช้' : 'ลง'} ${card.name} (${cost} DON!!)`
    )
  })
}

export function declareAttack(
  game: Game,
  attackerId: string,
  targetId: string,
  cards: Cards
): Game {
  if (!targetsOf(game, attackerId, cards).includes(targetId)) return game
  return change(game, (draft) => {
    const attacker = findPiece(draft, attackerId)!.piece
    const target = findPiece(draft, targetId)!.piece
    attacker.rested = true
    draft.battle = {
      attacker: attackerId,
      target: targetId,
      step: 'declared',
      boost: 0,
      used: [],
      damage: 0,
    }
    draft.log.push(
      `${pieceName(attacker, cards)} (${powerOf(attacker, cards, 'me')}) ตี ${pieceName(target, cards)} (${powerOf(target, cards, 'foe')})`
    )
  })
}

/** Ends the battle when an effect took one of the two cards away. */
function fightersLeft(game: Game): boolean {
  const { battle } = game
  const attacker = findPiece(game, battle?.attacker)
  const target = findPiece(game, battle?.target)
  return (
    attacker?.owner === 'me' &&
    FIELD.includes(attacker.zone) &&
    target?.owner === 'foe' &&
    FIELD.includes(target.zone)
  )
}

const callOff = (game: Game): Game =>
  addLog({ ...game, battle: null }, 'การต่อสู้จบลงเพราะการ์ดไม่อยู่บนสนามแล้ว')

/** Counter events in the defender's hand that the player has to carry out. */
export const eventsByHand = (game: Game, cards: Cards): Piece[] =>
  game.foe.hand.filter((piece) => {
    const card = cards.get(piece.cardId)
    return (
      isCounterEvent(card) &&
      !powerEvent(card) &&
      (card?.cost ?? 0) <= game.foe.don
    )
  })

/** The defender blocks or not, then the counters follow. */
export function answerAttack(game: Game, cards: Cards): Game {
  if (game.battle?.step !== 'declared') return game
  if (!fightersLeft(game)) return callOff(game)
  const { blocker } = chooseDefence(game, game.battle, cards, true)
  const next = change(game, (draft) => {
    const piece = findPiece(draft, blocker)?.piece
    if (!piece) return
    piece.rested = true
    draft.battle!.target = piece.id
    draft.log.push(`คู่แข่งบล็อกด้วย ${pieceName(piece, cards)}`)
  })
  if (eventsByHand(next, cards).length > 0)
    return { ...next, battle: { ...next.battle!, step: 'events' } }
  return addCounters(next, cards)
}

/** The defender plays an event whose effect the player carries out. */
export function playFoeEvent(game: Game, id: string, cards: Cards): Game {
  if (game.battle?.step !== 'events') return game
  return change(game, (draft) => {
    const piece = takeOut(draft, id)
    if (!piece) return
    const cost = cards.get(piece.cardId)?.cost ?? 0
    draft.foe.don = clampDon(draft.foe.don - cost)
    draft.foe.restedDon = clampDon(draft.foe.restedDon + cost)
    draft.foe.trash.push(piece)
    draft.battle!.used.push(piece)
    draft.log.push(`คู่แข่งใช้ ${pieceName(piece, cards)}`)
  })
}

export const addBoost = (game: Game, power: number): Game =>
  game.battle
    ? { ...game, battle: { ...game.battle, boost: game.battle.boost + power } }
    : game

/** The defender picks its counters and puts them on the table. */
export function addCounters(game: Game, cards: Cards): Game {
  if (!game.battle) return game
  if (!fightersLeft(game)) return callOff(game)
  const { used, discarded } = chooseDefence(game, game.battle, cards, false)
  return change(game, (draft) => {
    const { foe } = draft
    const battle = draft.battle!
    battle.step = 'countered'
    for (const id of used) {
      const piece = takeOut(draft, id)!
      const card = cards.get(piece.cardId)
      const event = powerEvent(card)
      const power = event?.power ?? card?.counter ?? 0
      const cost = event ? (card?.cost ?? 0) : 0
      foe.don -= cost
      foe.restedDon = clampDon(foe.restedDon + cost)
      if (event?.wholeTurn)
        findPiece(draft, battle.target)!.piece.power += power
      else battle.boost += power
      foe.trash.push(piece)
      battle.used.push(piece)
      draft.log.push(
        `คู่แข่ง${event ? 'ใช้' : 'เคาน์เตอร์ด้วย'} ${pieceName(piece, cards)} +${power}`
      )
    }
    for (const id of discarded) {
      const piece = takeOut(draft, id)!
      foe.trash.push(piece)
      draft.log.push(`คู่แข่งทิ้ง ${pieceName(piece, cards)} เป็นค่าใช้จ่าย`)
    }
  })
}

/** Turns over Life cards until the damage is done or one has a Trigger. */
function dealDamage(draft: Game, cards: Cards) {
  const { foe } = draft
  const battle = draft.battle!
  const attacker = findPiece(draft, battle.attacker)?.piece
  const banish = attacker ? hasKeyword(attacker, cards, 'banish') : false
  while (battle.damage > 0 && foe.life.length > 0) {
    battle.damage--
    const piece = foe.life.shift()!
    if (banish) {
      foe.trash.push(piece)
      draft.log.push(`ไลฟ์ ${pieceName(piece, cards)} ลงแทรชเพราะ Banish`)
    } else if (hasTrigger(cards.get(piece.cardId))) {
      battle.step = 'trigger'
      battle.revealed = piece
      return
    } else {
      foe.hand.push(piece)
      draft.log.push(`ไลฟ์ ${pieceName(piece, cards)} เข้ามือคู่แข่ง`)
    }
  }
  draft.battle = null
}

/** Compares the powers and carries out the result. */
export function resolveBattle(game: Game, cards: Cards): Game {
  if (game.battle?.step !== 'countered') return game
  if (!fightersLeft(game)) return callOff(game)
  return change(game, (draft) => {
    const battle = draft.battle!
    const attacker = findPiece(draft, battle.attacker)!.piece
    const target = findPiece(draft, battle.target)!
    const attack = powerOf(attacker, cards, 'me')
    const defence = powerOf(target.piece, cards, 'foe') + battle.boost
    if (attack < defence) {
      draft.log.push(`ตีไม่เข้า (${attack} ต่อ ${defence})`)
      draft.battle = null
    } else if (target.zone !== 'leader') {
      const piece = takeOut(draft, target.piece.id)!
      draft.foe.trash.push(reset(piece))
      draft.log.push(`${pieceName(piece, cards)} ถูก K.O.`)
      draft.battle = null
    } else if (draft.foe.life.length === 0) {
      draft.log.push('ตีเข้าลีดเดอร์ตอนไลฟ์หมด ชนะเกม')
      draft.battle = null
      draft.result = 'won'
    } else {
      // Two damage to the last Life card does not win the game.
      battle.damage = hasKeyword(attacker, cards, 'doubleAttack') ? 2 : 1
      draft.log.push(`ตีเข้าลีดเดอร์ (${attack} ต่อ ${defence})`)
      dealDamage(draft, cards)
    }
  })
}

/** Ends the turned over Trigger, which the player has carried out or not. */
export function closeTrigger(game: Game, used: boolean, cards: Cards): Game {
  if (game.battle?.step !== 'trigger' || !game.battle.revealed) return game
  return change(game, (draft) => {
    const piece = draft.battle!.revealed!
    draft.foe[used ? 'trash' : 'hand'].push(piece)
    draft.log.push(
      used
        ? `คู่แข่งใช้ Trigger ของ ${pieceName(piece, cards)}`
        : `ไลฟ์ ${pieceName(piece, cards)} เข้ามือคู่แข่ง`
    )
    delete draft.battle!.revealed
    dealDamage(draft, cards)
  })
}

export const endTurn = (game: Game): Game =>
  isFree(game)
    ? addLog({ ...game, result: 'failed' }, 'จบเทิร์นโดยยังปิดเกมไม่ได้')
    : game

const signed = (value: number) => (value > 0 ? `+${value}` : String(value))

/** Changes by hand during play, which also go into the list of moves. */
export const byHand = {
  power: (game: Game, id: string, by: number, cards: Cards) => {
    const place = findPiece(game, id)
    if (!place) return game
    return addLog(
      setPiece(game, id, { power: place.piece.power + by }),
      `ปรับพลัง ${pieceName(place.piece, cards)} ${signed(by)}`
    )
  },
  rested: (game: Game, id: string, rested: boolean, cards: Cards) => {
    const place = findPiece(game, id)
    if (!place) return game
    return addLog(
      setPiece(game, id, { rested }),
      `${rested ? 'จับนอน' : 'ตั้ง'} ${pieceName(place.piece, cards)}`
    )
  },
  keyword: (
    game: Game,
    id: string,
    keyword: Keyword,
    label: string,
    on: boolean,
    cards: Cards
  ) => {
    const place = findPiece(game, id)
    if (!place) return game
    return addLog(
      setPiece(game, id, {
        keywords: { ...place.piece.keywords, [keyword]: on },
      }),
      `${pieceName(place.piece, cards)} ${on ? 'ได้' : 'เสีย'} ${label}`
    )
  },
  move: (game: Game, id: string, owner: Owner, zone: Zone, cards: Cards) => {
    const place = findPiece(game, id)
    if (!place || game[owner][zone].length >= ZONE_LIMIT[zone]) return game
    const moved = movePiece(game, id, owner, zone)
    return addLog(
      // A Character that an effect plays also needs Rush to attack.
      zone === 'characters' ? setPiece(moved, id, { fresh: true }) : moved,
      `ย้าย ${pieceName(place.piece, cards)} ไป${zoneLabel[zone]}${ownerLabel[owner]}`
    )
  },
  add: (game: Game, cardId: string, owner: Owner, zone: Zone, cards: Cards) => {
    if (game[owner][zone].length >= ZONE_LIMIT[zone]) return game
    const added = change(game, (draft) => {
      const piece = newPiece(cardId, { fresh: zone === 'characters' })
      if (zone === 'life') draft[owner].life.unshift(piece)
      else draft[owner][zone].push(piece)
    })
    return addLog(
      added,
      `เพิ่ม ${pieceName(newPiece(cardId), cards)} ใน${zoneLabel[zone]}${ownerLabel[owner]}`
    )
  },
  don: (
    game: Game,
    owner: Owner,
    part: Partial<Pick<Side, 'don' | 'restedDon'>>
  ) => {
    const next = setDon(game, owner, part)
    return addLog(
      next,
      `ปรับ DON!! ${ownerLabel[owner]} เป็นพร้อมใช้ ${next[owner].don} นอน ${next[owner].restedDon}`
    )
  },
}
