import { type Action, type Choice, type ChoiceZone, type Seat } from './replay'

type Player = Record<ChoiceZone, unknown[]>
/** The board on which a player has to pick, as the file holds it. */
export type ChoiceView = { players: Record<Seat, Player> } & Record<
  string,
  unknown
>

/** Plays of their own, which the board shows well enough. */
const PLAYS =
  /^(play|declare|giveDon|mulligan|endTurn|chooseTurnOrder|resolveBattle|chooseEffectOrder)/
/** Lists of what can be picked, the widest one first. */
const OPTIONS = ['lookedAtInstanceIds', 'candidateInstanceIds', 'legalTargets']
const ZONES: ChoiceZone[] = ['deck', 'trash', 'hand', 'life']
const SEATS: Seat[] = [0, 1]

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const textsIn = (value: unknown) =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : []

/**
 * What a player could pick from the deck, the trash, a hand or the Life cards.
 * Picks on the field give nothing, because the board shows them.
 */
export function readChoice(
  { type, player }: { type: string; player: Seat },
  picked: string[],
  view: ChoiceView | undefined,
  codeOf: (id: string) => string
): Choice | undefined {
  if (!view || PLAYS.test(type)) return undefined
  // The game keeps each kind of question in a field of its own.
  const [name, question] = Object.entries(view).find(
    ([key, value]) =>
      key.startsWith('pending') && isObject(value) && value.player === player
  ) ?? ['', {}]
  const asked = question as Record<string, unknown>
  // An ability names its own card first and then what it costs.
  const chosen = type === 'activateAbility' ? picked.slice(1) : picked
  const listed =
    OPTIONS.map((key) => textsIn(asked[key])).find((ids) => ids.length > 0) ??
    []

  const zoneOf = (id: string) => {
    for (const seat of SEATS)
      for (const zone of ZONES)
        if (view.players[seat][zone].includes(id)) return { seat, zone }
    return undefined
  }
  const first = chosen[0] ?? listed[0]
  if (first === undefined) return undefined
  const place = zoneOf(first)
  // Cards that are being looked at lie in no zone for that time.
  const from = place?.zone ?? (/Deck|Scry/.test(name) ? 'deck' : undefined)
  if (!from) return undefined

  // Without a list, such as for a discard, it is the whole hand.
  const all =
    listed.length === 0 && place && from !== 'deck'
      ? textsIn(view.players[place.seat][from])
      : listed
  const ids = [...new Set([...all, ...chosen])]
  return {
    from,
    cards: ids.map(codeOf),
    picked: chosen.map((id) => ids.indexOf(id)),
    ...(typeof asked.code === 'string' && { source: asked.code }),
  }
}

/** Kinds of picks that a replay from before `choice` was kept still tells. */
const KNOWN: Record<string, ChoiceZone | undefined> = {
  resolveDeckLook: 'deck',
  resolveDeckSearch: undefined,
  resolveDiscard: 'hand',
  resolveHandPlay: 'hand',
}

/** The pick to show for an action. An older replay has only what was picked. */
export function choiceOf(
  action: Action
): (Omit<Choice, 'from'> & { from?: ChoiceZone }) | undefined {
  const { choice, type, cards } = action
  if (choice) return choice
  if (!(type in KNOWN) || !cards?.length) return undefined
  return { from: KNOWN[type], cards, picked: cards.map((_, i) => i) }
}
