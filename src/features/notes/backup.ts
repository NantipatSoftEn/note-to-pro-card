import { z } from 'zod'
import { type CollectionData } from '@/stores/collection-store'
import { CARD_COLORS, CARD_TYPES } from '@/features/cards/data/card'
import { idbEntries, idbSet } from '@/features/cards/lib/idb'
import { BOARD_COLOR_IDS, DON_MAX } from '@/features/decks/data/combos'
import { puzzleSchema } from '@/features/lethal/data/puzzle'

const cardSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(CARD_TYPES),
  colors: z.array(z.enum(CARD_COLORS)),
  cost: z.number().nullable(),
  power: z.number().nullable(),
  counter: z.number().nullable(),
  life: z.number().nullable(),
  attribute: z.string(),
  traits: z.string(),
  rarity: z.string(),
  setId: z.string(),
  setName: z.string(),
  effect: z.string(),
  custom: z.boolean().optional(),
  updatedAt: z.number().optional(),
})

const at = { id: z.string(), x: z.number(), y: z.number() }
const comboSchema = z.object({
  id: z.string(),
  name: z.string(),
  cards: z.array(
    z.object({
      ...at,
      cardId: z.string(),
      key: z.boolean(),
      foe: z.boolean().optional(),
    })
  ),
  notes: z.array(
    z.object({
      ...at,
      text: z.string(),
      color: z.enum(BOARD_COLOR_IDS).optional(),
    })
  ),
  links: z.array(
    z.object({
      id: z.string(),
      from: z.string(),
      to: z.string(),
      text: z.string(),
    })
  ),
  frames: z
    .array(
      z.object({
        ...at,
        width: z.number(),
        height: z.number(),
        name: z.string(),
        color: z.enum(BOARD_COLOR_IDS),
        locked: z.boolean(),
      })
    )
    .optional(),
  dons: z
    .array(
      z.object({
        ...at,
        count: z.number().int().min(1).max(DON_MAX),
        rested: z.boolean(),
        on: z.string().optional(),
      })
    )
    .optional(),
})

const matchupSchema = z.object({
  id: z.string(),
  name: z.string(),
  deckId: z.string().optional(),
  leaderId: z.string(),
  turn: z.enum(['first', 'second']).nullable(),
  keep: z.string(),
  watch: z.string(),
  plan: z.string(),
  combos: z.array(comboSchema),
})

const backupSchema = z.object({
  app: z.literal('note-to-pro-card'),
  version: z.literal(1),
  notes: z.record(
    z.string(),
    z.object({ text: z.string(), thai: z.string(), updatedAt: z.number() })
  ),
  customCards: z.array(cardSchema),
  decks: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      leaderId: z.string().nullable(),
      cards: z.record(z.string(), z.number().int().positive()),
      note: z.string(),
      combos: z.array(comboSchema).optional(),
      matchups: z.array(matchupSchema).optional(),
      updatedAt: z.number(),
    })
  ),
  /** Missing in backups from before there were puzzles. */
  puzzles: z.array(puzzleSchema).default([]),
  photos: z.record(z.string(), z.string().startsWith('data:image/')),
})

export async function createBackup({
  notes,
  customCards,
  decks,
  puzzles,
}: CollectionData): Promise<string> {
  const photos = Object.fromEntries(await idbEntries<string>('photos'))
  return JSON.stringify({
    app: 'note-to-pro-card',
    version: 1,
    notes,
    customCards,
    decks,
    puzzles,
    photos,
  })
}

/** Restores the photos and returns the rest of the backup for the store. */
export async function readBackup(json: string): Promise<CollectionData> {
  const { photos, ...data } = backupSchema.parse(JSON.parse(json))
  for (const [cardId, photo] of Object.entries(photos))
    await idbSet('photos', cardId, photo)
  return data
}
