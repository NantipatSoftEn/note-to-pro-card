import { z } from 'zod'

export const KEYWORDS = [
  'blocker',
  'rush',
  'rushCharacter',
  'doubleAttack',
  'banish',
  'unblockable',
] as const
export type Keyword = (typeof KEYWORDS)[number]

/** One card in a puzzle, wherever it lies. */
export type Piece = {
  id: string
  /** Empty for a card that nobody knows, such as an unnamed Life card. */
  cardId: string
  rested: boolean
  /** Given DON!! cards. */
  don: number
  /** Added to the printed power for this turn. */
  power: number
  /** Played this turn, so it needs Rush to attack. */
  fresh: boolean
  /** Keywords given or taken by hand. The others come from the card's text. */
  keywords: Partial<Record<Keyword, boolean>>
}

export const ZONES = [
  'leader',
  'characters',
  'stage',
  'hand',
  'life',
  'trash',
] as const
export type Zone = (typeof ZONES)[number]

/** The name of a place to drop a card on. A whole mat is one too. */
export const dropName = (owner: Owner, zone: Zone | 'mat') => `${owner}-${zone}`
export type Owner = 'me' | 'foe'

/** One player's cards. The first Life card is the top one. */
export type Side = Record<Zone, Piece[]> & {
  /** Active DON!! cards in the cost area. */
  don: number
  restedDon: number
}

export type Puzzle = {
  id: string
  name: string
  note: string
  me: Side
  foe: Side
  /** The moves of a win that was kept as the answer. */
  solution: string[]
  updatedAt: number
}

export const ZONE_LIMIT: Record<Zone, number> = {
  leader: 1,
  characters: 5,
  stage: 1,
  hand: 30,
  life: 10,
  trash: 60,
}
export const MAX_DON = 10

export const zoneLabel: Record<Zone, string> = {
  leader: 'ลีดเดอร์',
  characters: 'ตัวละคร',
  stage: 'สเตจ',
  hand: 'มือ',
  life: 'ไลฟ์',
  trash: 'แทรช',
}
export const ownerLabel: Record<Owner, string> = {
  me: 'ฝั่งเรา',
  foe: 'คู่แข่ง',
}

export const newPiece = (cardId: string, part: Partial<Piece> = {}): Piece => ({
  id: crypto.randomUUID(),
  cardId,
  rested: false,
  don: 0,
  power: 0,
  fresh: false,
  keywords: {},
  ...part,
})

const newSide = (don: number): Side => ({
  leader: [],
  characters: [],
  stage: [],
  hand: [],
  life: [],
  trash: [],
  don,
  restedDon: 0,
})

export const newPuzzle = (name: string): Puzzle => ({
  id: crypto.randomUUID(),
  name,
  note: '',
  me: newSide(MAX_DON),
  foe: newSide(0),
  solution: [],
  updatedAt: Date.now(),
})

/** What still has to be set before the puzzle can be played. */
export function missingParts({ me, foe }: Pick<Puzzle, Owner>): string[] {
  return [
    ...(me.leader.length ? [] : ['ลีดเดอร์ฝั่งเรา']),
    ...(foe.leader.length ? [] : ['ลีดเดอร์คู่แข่ง']),
  ]
}

const keywordsSchema = z.partialRecord(z.enum(KEYWORDS), z.boolean())
const donSchema = z.number().int().min(0).max(MAX_DON)
const powerSchema = z.number().int().min(-99000).max(99000)

const pieceSchema = z.object({
  id: z.string(),
  cardId: z.string(),
  rested: z.boolean(),
  don: donSchema,
  power: powerSchema,
  fresh: z.boolean(),
  keywords: keywordsSchema,
})
const zoneSchema = (zone: Zone) => z.array(pieceSchema).max(ZONE_LIMIT[zone])
const sideSchema = z.object({
  leader: zoneSchema('leader'),
  characters: zoneSchema('characters'),
  stage: zoneSchema('stage'),
  hand: zoneSchema('hand'),
  life: zoneSchema('life'),
  trash: zoneSchema('trash'),
  don: donSchema,
  restedDon: donSchema,
})
export const puzzleSchema = z.object({
  id: z.string(),
  name: z.string(),
  note: z.string(),
  me: sideSchema,
  foe: sideSchema,
  solution: z.array(z.string()),
  updatedAt: z.number(),
})

/** In a link a piece is its card number, or a list when it has a state. */
const sharedPieceSchema = z.union([
  z.string().max(40),
  z.tuple([
    z.string().max(40),
    z.boolean(),
    donSchema,
    powerSchema,
    z.boolean(),
    keywordsSchema,
  ]),
])
const sharedSideSchema = z.tuple([
  ...([
    z.array(sharedPieceSchema).max(ZONE_LIMIT.leader),
    z.array(sharedPieceSchema).max(ZONE_LIMIT.characters),
    z.array(sharedPieceSchema).max(ZONE_LIMIT.stage),
    z.array(sharedPieceSchema).max(ZONE_LIMIT.hand),
    z.array(sharedPieceSchema).max(ZONE_LIMIT.life),
    z.array(sharedPieceSchema).max(ZONE_LIMIT.trash),
  ] as const),
  donSchema,
  donSchema,
])
const sharedSchema = z.object({
  v: z.literal(1),
  name: z.string().max(200),
  note: z.string().max(2000),
  me: sharedSideSchema,
  foe: sharedSideSchema,
})
type SharedPiece = z.infer<typeof sharedPieceSchema>
type SharedSide = z.infer<typeof sharedSideSchema>

function packPiece(piece: Piece): SharedPiece {
  const { cardId, rested, don, power, fresh, keywords } = piece
  const plain =
    !rested && !don && !power && !fresh && Object.keys(keywords).length === 0
  return plain ? cardId : [cardId, rested, don, power, fresh, keywords]
}

function unpackPiece(shared: SharedPiece): Piece {
  if (typeof shared === 'string') return newPiece(shared)
  const [cardId, rested, don, power, fresh, keywords] = shared
  return newPiece(cardId, { rested, don, power, fresh, keywords })
}

const packSide = (side: Side): SharedSide => [
  side.leader.map(packPiece),
  side.characters.map(packPiece),
  side.stage.map(packPiece),
  side.hand.map(packPiece),
  side.life.map(packPiece),
  side.trash.map(packPiece),
  side.don,
  side.restedDon,
]

const unpackSide = (shared: SharedSide): Side => ({
  leader: shared[0].map(unpackPiece),
  characters: shared[1].map(unpackPiece),
  stage: shared[2].map(unpackPiece),
  hand: shared[3].map(unpackPiece),
  life: shared[4].map(unpackPiece),
  trash: shared[5].map(unpackPiece),
  don: shared[6],
  restedDon: shared[7],
})

/** The puzzle as text for a link. The answer stays out of it. */
export function toShareCode({ name, note, me, foe }: Puzzle): string {
  const json = JSON.stringify({
    v: 1,
    name: name.slice(0, 200),
    note: note.slice(0, 2000),
    me: packSide(me),
    foe: packSide(foe),
  } satisfies z.infer<typeof sharedSchema>)
  const bytes = new TextEncoder().encode(json)
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

/** Null when the link is broken. */
export function fromShareCode(code: string): Puzzle | null {
  try {
    const text = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
    const bytes = Uint8Array.from(text, (char) => char.charCodeAt(0))
    const shared = sharedSchema.parse(
      JSON.parse(new TextDecoder().decode(bytes))
    )
    return {
      ...newPuzzle(shared.name),
      note: shared.note,
      me: unpackSide(shared.me),
      foe: unpackSide(shared.foe),
    }
  } catch {
    return null
  }
}
