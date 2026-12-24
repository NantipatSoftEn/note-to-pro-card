/** A card on a board. The same card can be on it more than once. */
export type ComboCard = {
  id: string
  cardId: string
  x: number
  y: number
  /** A key card of this combo. The others support it. */
  key: boolean
  /** The opponent's card, on the board of a matchup. */
  foe?: boolean
}
export type ComboNote = { id: string; text: string; x: number; y: number }
/** An arrow from one card on the board to another, by their ids. */
export type ComboLink = { id: string; from: string; to: string; text: string }

/** One combo of a deck, laid out by hand on its own board. */
export type Combo = {
  id: string
  name: string
  cards: ComboCard[]
  notes: ComboNote[]
  links: ComboLink[]
}

export type Box = { x: number; y: number; width: number; height: number }
type Point = { x: number; y: number }

export const NOTE_WIDTH = 190
const KEY_SIZE = { width: 150, height: 210 }
const SUPPORT_SIZE = { width: 120, height: 168 }
/** Room between cards that are placed without a drag, for the arrows. */
const GAP = 70

export const cardSize = (isKey: boolean) => (isKey ? KEY_SIZE : SUPPORT_SIZE)

export const newCombo = (name: string): Combo => ({
  id: crypto.randomUUID(),
  name,
  cards: [],
  notes: [],
  links: [],
})

export const addCard = (
  combo: Combo,
  cardId: string,
  at: Point,
  foe = false
): Combo => ({
  ...combo,
  cards: [
    ...combo.cards,
    {
      id: crypto.randomUUID(),
      cardId,
      x: at.x,
      y: at.y,
      key: false,
      ...(foe && { foe }),
    },
  ],
})

export const addNote = (combo: Combo, at: Point): Combo => ({
  ...combo,
  notes: [
    ...combo.notes,
    { id: crypto.randomUUID(), text: '', x: at.x, y: at.y },
  ],
})

/** Adds an arrow. Two cards have one at most, so a second one turns it. */
export function addLink(
  combo: Combo,
  { id, from, to }: Omit<ComboLink, 'text'>
): Combo {
  if (from === to) return combo
  const old = combo.links.find(
    (link) =>
      (link.from === from && link.to === to) ||
      (link.from === to && link.to === from)
  )
  return {
    ...combo,
    links: [
      ...combo.links.filter((link) => link !== old),
      { id, from, to, text: old?.text ?? '' },
    ],
  }
}

const change = <T extends { id: string }>(
  items: T[],
  id: string,
  part: Partial<T>
): T[] => items.map((item) => (item.id === id ? { ...item, ...part } : item))

/** Changes the card, note or arrow with this id. */
export const updateItem = (
  combo: Combo,
  id: string,
  part: Partial<Point & Pick<ComboCard, 'key'> & Pick<ComboNote, 'text'>>
): Combo => ({
  ...combo,
  cards: change(combo.cards, id, part),
  notes: change(combo.notes, id, part),
  links: change(combo.links, id, part),
})

/** Removes cards, notes and arrows, and the arrows of the removed cards. */
export function removeItems(combo: Combo, ids: string[]): Combo {
  const gone = new Set(ids)
  return {
    ...combo,
    cards: combo.cards.filter(({ id }) => !gone.has(id)),
    notes: combo.notes.filter(({ id }) => !gone.has(id)),
    links: combo.links.filter(
      ({ id, from, to }) => !gone.has(id) && !gone.has(from) && !gone.has(to)
    ),
  }
}

/** The first free place for a card or note, in rows inside the visible area. */
export function freeSpot(combo: Combo, view: Box): Point {
  const stepX = KEY_SIZE.width + GAP
  const stepY = KEY_SIZE.height + GAP / 2
  const columns = Math.max(1, Math.floor((view.width - GAP / 2) / stepX))
  const taken = [...combo.cards, ...combo.notes]
  for (let i = 0; ; i++) {
    const x = Math.round(view.x + GAP / 2 + (i % columns) * stepX)
    const y = Math.round(view.y + GAP / 2 + Math.floor(i / columns) * stepY)
    const free = taken.every(
      (item) =>
        Math.abs(item.x - x) >= KEY_SIZE.width ||
        Math.abs(item.y - y) >= KEY_SIZE.height
    )
    if (free) return { x, y }
  }
}

/** Where the line from the middle of a box to a point leaves the box. */
function edgeOf(box: Box, to: Point): Point {
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const dx = to.x - x
  const dy = to.y - y
  const scale = Math.min(
    1,
    box.width / 2 / Math.max(Math.abs(dx), 0.001),
    box.height / 2 / Math.max(Math.abs(dy), 0.001)
  )
  return { x: x + dx * scale, y: y + dy * scale }
}

const middle = (box: Box): Point => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
})

/** The ends of the arrow between two boxes. */
export const linkEnds = (from: Box, to: Box): [Point, Point] => [
  edgeOf(from, middle(to)),
  edgeOf(to, middle(from)),
]
