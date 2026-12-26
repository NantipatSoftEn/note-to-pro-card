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
export type ComboNote = {
  id: string
  text: string
  x: number
  y: number
  /** Missing in notes from before they had colours, which are yellow. */
  color?: BoardColor
}
/** A box that groups what lies inside it. */
export type ComboFrame = {
  id: string
  name: string
  color: BoardColor
  /** Whether the box and what lies inside it are held in place. */
  locked: boolean
} & Box
/** A pile of DON!! cards, drawn as many times as it counts. */
export type ComboDon = {
  id: string
  x: number
  y: number
  /** From 1 to DON_MAX. */
  count: number
  /** Whether the whole pile is turned sideways, as used DON!! is. */
  rested: boolean
  /** The board id of the card it is given to, which it moves with. */
  on?: string
}
/** An arrow from one card on the board to another, by their ids. */
export type ComboLink = { id: string; from: string; to: string; text: string }

/** One combo of a deck, laid out by hand on its own board. */
export type Combo = {
  id: string
  name: string
  cards: ComboCard[]
  notes: ComboNote[]
  links: ComboLink[]
  /** Missing in combos from before there were group boxes. */
  frames?: ComboFrame[]
  /** Missing in combos from before there were DON!! piles. */
  dons?: ComboDon[]
}

export type Box = { x: number; y: number; width: number; height: number }
type Point = { x: number; y: number }

/** The colours of boxes and notes. All papers are light, for dark text. */
export const BOARD_COLORS = {
  yellow: { label: 'เหลือง', paper: '#fef3c7', line: '#d97706' },
  orange: { label: 'ส้ม', paper: '#ffedd5', line: '#ea580c' },
  red: { label: 'แดง', paper: '#fee2e2', line: '#dc2626' },
  pink: { label: 'ชมพู', paper: '#fce7f3', line: '#db2777' },
  purple: { label: 'ม่วง', paper: '#ede9fe', line: '#7c3aed' },
  blue: { label: 'น้ำเงิน', paper: '#dbeafe', line: '#2563eb' },
  green: { label: 'เขียว', paper: '#dcfce7', line: '#16a34a' },
  gray: { label: 'เทา', paper: '#e7e5e4', line: '#78716c' },
} as const
export type BoardColor = keyof typeof BOARD_COLORS
export const BOARD_COLOR_IDS = Object.keys(BOARD_COLORS) as [
  BoardColor,
  ...BoardColor[],
]

/** Colours by name, also one that a newer version of the site has saved. */
export const boardColor = (color: BoardColor = 'yellow') =>
  BOARD_COLORS[color] ?? BOARD_COLORS.yellow

export const NOTE_WIDTH = 190
/** A guess, because a note is as high as its text. */
const NOTE_HEIGHT = 80
export const FRAME_MIN = { width: 220, height: 120 }
const KEY_SIZE = { width: 150, height: 210 }
const SUPPORT_SIZE = { width: 120, height: 168 }
export const DON_MAX = 10
/** The power that one given DON!! adds. */
export const DON_POWER = 1000
const DON_SIZE = { width: 60, height: 84 }
/** How much of each DON!! stays in sight under the next one. */
const DON_STEP = 14
/** Room between cards that are placed without a drag, for the arrows. */
const GAP = 70
/** How far a copy lies from the first one, both ways. */
const PASTE_STEP = 40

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

/** Adds a pile of one DON!!, given to the card that it is placed on. */
export const addDon = (
  combo: Combo,
  at: Point,
  id: string = crypto.randomUUID()
): Combo =>
  settleDons(
    {
      ...combo,
      dons: [
        ...(combo.dons ?? []),
        { id, x: at.x, y: at.y, count: 1, rested: false },
      ],
    },
    [id]
  )

export const addFrame = (combo: Combo, id: string, box: Box): Combo => ({
  ...combo,
  frames: [
    ...(combo.frames ?? []),
    { id, name: '', color: 'blue', locked: false, ...box },
  ],
})

export const cardBox = ({ x, y, key }: ComboCard): Box => ({
  x,
  y,
  ...cardSize(key),
})
export const noteBox = ({ x, y }: ComboNote): Box => ({
  x,
  y,
  width: NOTE_WIDTH,
  height: NOTE_HEIGHT,
})

/** Where each DON!! of a pile lies, from the lowest to the top one. */
export function donSpots({ x, y, count, rested }: Omit<ComboDon, 'id'>): Box[] {
  const { width, height } = DON_SIZE
  const size = rested ? { width: height, height: width } : DON_SIZE
  return Array.from({ length: count }, (_, i) => ({
    x: x + i * DON_STEP,
    y,
    ...size,
  }))
}
export function donBox(don: Omit<ComboDon, 'id'>): Box {
  const spots = donSpots(don)
  const top = spots[spots.length - 1]
  return { ...spots[0], width: top.x + top.width - don.x }
}

const contains = (box: Box, { x, y }: Point) =>
  x >= box.x && y >= box.y && x <= box.x + box.width && y <= box.y + box.height

/** Gives these piles to the cards they lie on, or takes them off the cards. */
export function settleDons(combo: Combo, ids: string[]): Combo {
  const placed = new Set(ids)
  if (!combo.dons?.some(({ id }) => placed.has(id))) return combo
  return {
    ...combo,
    dons: combo.dons.map((don) => {
      if (!placed.has(don.id)) return don
      const { on, ...free } = don
      const under = combo.cards.filter((card) =>
        contains(cardBox(card), middle(donBox(don)))
      )
      const card = under.find(({ id }) => id === on) ?? under.at(-1)
      return card ? { ...free, on: card.id } : free
    }),
  }
}

/**
 * The ids of cards, notes and piles with their middle in a box, and of boxes
 * in it. A pile on a card is where its card is.
 */
export function insideFrame(combo: Combo, frame: ComboFrame): string[] {
  const holds = (point: Point) => contains(frame, point)
  const cards = combo.cards.filter((card) => holds(middle(cardBox(card))))
  const cardIds = new Set(cards.map(({ id }) => id))
  return [
    ...cards,
    ...(combo.dons ?? []).filter((don) =>
      don.on ? cardIds.has(don.on) : holds(middle(donBox(don)))
    ),
    ...combo.notes.filter((note) => holds(middle(noteBox(note)))),
    ...(combo.frames ?? []).filter(
      (item) =>
        item.id !== frame.id &&
        // Of two boxes in the same place, neither is inside the other.
        item.width * item.height < frame.width * frame.height &&
        holds(item) &&
        holds({ x: item.x + item.width, y: item.y + item.height })
    ),
  ].map(({ id }) => id)
}

/** The ids of locked boxes and of everything inside them. */
export const lockedIds = (combo: Combo): Set<string> =>
  new Set(
    (combo.frames ?? [])
      .filter(({ locked }) => locked)
      .flatMap((frame) => [frame.id, ...insideFrame(combo, frame)])
  )

/** What the given boxes take along when they move: all inside, unless locked. */
export function carriedBy(combo: Combo, ids: string[]): string[] {
  const locked = lockedIds(combo)
  const inside = (combo.frames ?? [])
    .filter(({ id }) => ids.includes(id))
    .flatMap((frame) => insideFrame(combo, frame))
  return [...new Set(inside)].filter(
    (id) => !ids.includes(id) && !locked.has(id)
  )
}

/**
 * Puts items at new places. The carried ones, which are those inside a moved
 * box, go the same way as that box. A pile on a card goes with its card.
 */
export function moveItems(
  combo: Combo,
  moves: { id: string; position: Point }[],
  carried = carriedBy(
    combo,
    moves.map(({ id }) => id)
  )
): Combo {
  const to = new Map(moves.map(({ id, position }) => [id, position]))
  const lead = combo.frames?.find(({ id }) => to.has(id))
  const goal = lead && to.get(lead.id)
  const along = new Set(carried)
  const move = <T extends Point & { id: string }>(item: T): T => {
    const position = to.get(item.id)
    if (position) return { ...item, x: position.x, y: position.y }
    if (!lead || !goal || !along.has(item.id)) return item
    return {
      ...item,
      x: item.x + goal.x - lead.x,
      y: item.y + goal.y - lead.y,
    }
  }
  const cards = combo.cards.map(move)
  const moveDon = (don: ComboDon): ComboDon => {
    const index = combo.cards.findIndex(({ id }) => id === don.on)
    if (to.has(don.id) || index < 0) return move(don)
    const [before, after] = [combo.cards[index], cards[index]]
    return {
      ...don,
      x: don.x + after.x - before.x,
      y: don.y + after.y - before.y,
    }
  }
  return {
    ...combo,
    cards,
    notes: combo.notes.map(move),
    ...(combo.frames && { frames: combo.frames.map(move) }),
    ...(combo.dons && { dons: combo.dons.map(moveDon) }),
  }
}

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

/** Changes the card, note, arrow, box or pile with this id. */
export const updateItem = (
  combo: Combo,
  id: string,
  part: Partial<
    Pick<ComboCard, 'key'> &
      Pick<ComboNote, 'text'> &
      Omit<ComboFrame, 'id'> &
      Pick<ComboDon, 'count' | 'rested'>
  >
): Combo => ({
  ...combo,
  cards: change(combo.cards, id, part),
  notes: change(combo.notes, id, part),
  links: change(combo.links, id, part),
  ...(combo.frames && { frames: change(combo.frames, id, part) }),
  ...(combo.dons && { dons: change(combo.dons, id, part) }),
})

/** Removes items, and the arrows and piles of removed cards. A box leaves its content. */
export function removeItems(combo: Combo, ids: string[]): Combo {
  const gone = new Set(ids)
  return {
    ...combo,
    cards: combo.cards.filter(({ id }) => !gone.has(id)),
    notes: combo.notes.filter(({ id }) => !gone.has(id)),
    links: combo.links.filter(
      ({ id, from, to }) => !gone.has(id) && !gone.has(from) && !gone.has(to)
    ),
    ...(combo.frames && {
      frames: combo.frames.filter(({ id }) => !gone.has(id)),
    }),
    ...(combo.dons && {
      dons: combo.dons.filter(
        ({ id, on }) => !gone.has(id) && !(on && gone.has(on))
      ),
    }),
  }
}

/** Copied items of a board, with the places they had on it. */
export type BoardClip = Required<
  Pick<Combo, 'cards' | 'notes' | 'links' | 'frames' | 'dons'>
>

export const clipSize = ({ cards, notes, frames, dons }: BoardClip) =>
  cards.length + notes.length + frames.length + dons.length

/** The items with these ids, what is in or on them, and arrows between them. */
export function copyItems(combo: Combo, ids: Iterable<string>): BoardClip {
  const taken = new Set(ids)
  const frames = combo.frames ?? []
  for (const frame of frames.filter(({ id }) => taken.has(id)))
    for (const id of insideFrame(combo, frame)) taken.add(id)
  const isTaken = ({ id }: { id: string }) => taken.has(id)
  return {
    cards: combo.cards.filter(isTaken),
    notes: combo.notes.filter(isTaken),
    links: combo.links.filter(
      ({ from, to }) => taken.has(from) && taken.has(to)
    ),
    frames: frames.filter(isTaken),
    dons: (combo.dons ?? []).filter(
      ({ id, on }) => taken.has(id) || (on !== undefined && taken.has(on))
    ),
  }
}

/**
 * Adds copies of the items beside the first ones, or in the middle of the
 * visible area when that place is out of sight. Returns the new ids too.
 */
export function pasteItems(
  combo: Combo,
  clip: BoardClip,
  view: Box
): { combo: Combo; ids: string[]; box: Box } {
  const boxes = [
    ...clip.cards.map(cardBox),
    ...clip.notes.map(noteBox),
    ...clip.dons.map(donBox),
    ...clip.frames,
  ]
  const x = Math.min(...boxes.map((box) => box.x))
  const y = Math.min(...boxes.map((box) => box.y))
  const width = Math.max(...boxes.map((box) => box.x + box.width)) - x
  const height = Math.max(...boxes.map((box) => box.y + box.height)) - y
  const inSight =
    x >= view.x &&
    y >= view.y &&
    x < view.x + view.width &&
    y < view.y + view.height
  const start = inSight
    ? { x: 0, y: 0 }
    : {
        x: Math.round(view.x + (view.width - width) / 2 - x),
        y: Math.round(view.y + (view.height - height) / 2 - y),
      }

  const newIds = new Map(
    [...clip.cards, ...clip.notes, ...clip.frames, ...clip.dons].map(
      ({ id }) => [id, crypto.randomUUID() as string]
    )
  )
  const newId = (id: string) => newIds.get(id) ?? id
  const ids = [...newIds.values()]
  const taken = new Set(
    [
      ...combo.cards,
      ...combo.notes,
      ...(combo.frames ?? []),
      ...(combo.dons ?? []),
    ].map((item) => `${item.x},${item.y}`)
  )
  for (let step = 0; ; step += PASTE_STEP) {
    const by = { x: start.x + step, y: start.y + step }
    const put = <T extends Point & { id: string }>(item: T): T => ({
      ...item,
      id: newId(item.id),
      x: item.x + by.x,
      y: item.y + by.y,
    })
    const cards = clip.cards.map(put)
    const notes = clip.notes.map(put)
    // A copy is there to be moved.
    const frames = clip.frames.map((frame) => ({
      ...put(frame),
      locked: false,
    }))
    // The card of a pile may not have been copied with it.
    const dons = clip.dons.map((don) => {
      const { on, ...free } = put(don)
      const card = on && newIds.get(on)
      return card ? { ...free, on: card } : free
    })
    if (
      [...cards, ...notes, ...frames, ...dons].some((i) =>
        taken.has(`${i.x},${i.y}`)
      )
    )
      continue
    const added: Combo = {
      ...combo,
      cards: [...combo.cards, ...cards],
      notes: [...combo.notes, ...notes],
      links: [
        ...combo.links,
        ...clip.links.map((link) => ({
          ...link,
          id: crypto.randomUUID(),
          from: newId(link.from),
          to: newId(link.to),
        })),
      ],
      ...((combo.frames || frames.length > 0) && {
        frames: [...(combo.frames ?? []), ...frames],
      }),
      ...((combo.dons || dons.length > 0) && {
        dons: [...(combo.dons ?? []), ...dons],
      }),
    }
    const next = settleDons(
      added,
      dons.flatMap((don) => ('on' in don ? [] : [don.id]))
    )
    const locked = lockedIds(next)
    // In a locked box, the copies could not be moved.
    if (ids.some((id) => locked.has(id))) continue
    return {
      combo: next,
      ids,
      box: { x: x + by.x, y: y + by.y, width, height },
    }
  }
}

/** The first free place for a card or note, in rows inside the visible area. */
export function freeSpot(combo: Combo, view: Box): Point {
  const stepX = KEY_SIZE.width + GAP
  const stepY = KEY_SIZE.height + GAP / 2
  const columns = Math.max(1, Math.floor((view.width - GAP / 2) / stepX))
  const taken = [...combo.cards, ...combo.notes, ...(combo.dons ?? [])]
  const locked = (combo.frames ?? []).filter((frame) => frame.locked)
  for (let i = 0; ; i++) {
    const x = Math.round(view.x + GAP / 2 + (i % columns) * stepX)
    const y = Math.round(view.y + GAP / 2 + Math.floor(i / columns) * stepY)
    const free =
      taken.every(
        (item) =>
          Math.abs(item.x - x) >= KEY_SIZE.width ||
          Math.abs(item.y - y) >= KEY_SIZE.height
      ) &&
      // In a locked box, it could not be moved after that.
      locked.every(
        (frame) =>
          x + KEY_SIZE.width <= frame.x ||
          x >= frame.x + frame.width ||
          y + KEY_SIZE.height <= frame.y ||
          y >= frame.y + frame.height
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
