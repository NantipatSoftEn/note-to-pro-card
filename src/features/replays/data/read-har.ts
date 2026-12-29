import { z } from 'zod'
import { ZONES } from '@/features/lethal/data/puzzle'
import { type ChoiceView, readChoice } from './choice'
import {
  type Action,
  type Frame,
  type Replay,
  type ReplayDeck,
  type ReplayPiece,
  type Seat,
  type SideFrame,
} from './replay'

export type ImportedReplay = {
  matchId: string
  replay: Replay
  /** By seat. Empty when the file does not have them. */
  names: [string, string]
  /** Moments that the page shows but the file lacks. */
  missing: number
}

/** Said to the user as it is. */
export class ReplayFileError extends Error {}

const seatSchema = z.union([z.literal(0), z.literal(1)])
const intentSchema = z.looseObject({ type: z.string(), player: seatSchema })
type Intent = z.infer<typeof intentSchema>

const deckSchema = z.object({ leader: z.string(), deck: z.array(z.string()) })
// The ticket also holds the user's id and a signature. They are never read.
const startSchema = z.object({
  t: z.literal('replay'),
  ticket: z.object({
    id: z.string(),
    record: z.object({
      decks: z.object({ 0: deckSchema, 1: deckSchema }),
      firstPlayer: seatSchema,
      intents: z.array(intentSchema),
      result: z.object({ winner: seatSchema.nullish() }).nullish(),
    }),
  }),
})
const requestSchema = z.object({
  t: z.literal('rp'),
  step: z.number().int().min(0),
  reqId: z.number(),
})

const playerSchema = z.object({
  leaderInstanceId: z.string(),
  deck: z.array(z.unknown()),
  hand: z.array(z.string()),
  characters: z.array(z.string()),
  stage: z.string().nullable(),
  trash: z.array(z.string()),
  life: z.array(z.string()),
  costArea: z.array(z.string()),
})
const instanceSchema = z.object({
  code: z.string(),
  orientation: z.string(),
  attachedDon: z.array(z.unknown()),
})
const stateSchema = z.object({
  t: z.literal('state'),
  reqId: z.number(),
  // The questions to the players lie beside these, under many names.
  view: z.looseObject({
    turnPlayer: seatSchema,
    turnNumber: z.number().int(),
    players: z.object({ 0: playerSchema, 1: playerSchema }),
    instances: z.record(z.string(), instanceSchema),
  }),
  offers: z
    .object({
      facts: z.record(z.string(), z.object({ p: z.number().optional() })),
    })
    .nullish()
    .catch(undefined),
})
type State = z.infer<typeof stateSchema>

/** What came of each action. The game does not need it to be shown. */
const infoSchema = z.object({
  t: z.literal('replayInfo'),
  pack: z.object({
    steps: z.array(
      z.object({ ev: z.array(z.looseObject({ type: z.string() })) })
    ),
  }),
})
type Outcomes = z.infer<typeof infoSchema>['pack']['steps']
const battleSchema = z.object({
  attackerPower: z.number(),
  defenderPower: z.number(),
  attackerWon: z.boolean(),
})

const harSchema = z.object({
  log: z.object({
    entries: z.array(
      z.object({
        response: z
          .object({
            content: z.object({ text: z.string().optional() }).optional(),
          })
          .optional(),
        _webSocketMessages: z.array(z.object({ data: z.string() })).optional(),
      })
    ),
  }),
})

type Socket = {
  start: z.infer<typeof startSchema>['ticket']
  states: Map<number, State>
  outcomes: Outcomes
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** The replays that one connection carried, with the board of each step. */
function readSocket(messages: { data: string }[]): Socket[] {
  const sockets: Socket[] = []
  let steps = new Map<number, number>()
  for (const { data } of messages) {
    const message = parseJson(data)
    const kind = (message as { t?: unknown } | null | undefined)?.t
    const current = sockets.at(-1)
    if (kind === 'replay') {
      const start = startSchema.safeParse(message)
      if (!start.success)
        throw new ReplayFileError(
          'รูปแบบรีเพลย์ในไฟล์เปลี่ยนไปจากที่เว็บรู้จัก จึงยังนำเข้าไม่ได้'
        )
      sockets.push({
        start: start.data.ticket,
        states: new Map(),
        outcomes: [],
      })
      steps = new Map()
    } else if (kind === 'replayInfo' && current) {
      const info = infoSchema.safeParse(message)
      if (info.success) current.outcomes = info.data.pack.steps
    } else if (kind === 'rp') {
      const request = requestSchema.safeParse(message)
      if (request.success) steps.set(request.data.reqId, request.data.step)
    } else if (kind === 'state' && current) {
      const state = stateSchema.safeParse(message)
      const step = state.success ? steps.get(state.data.reqId) : undefined
      if (state.success && step !== undefined)
        current.states.set(step, state.data)
    }
  }
  return sockets
}

const isCard = (id: string) => !/-don\d+$/.test(id)

/** Every card that an action names, but for those it attacks from and to. */
function idsIn(intent: Intent): string[] {
  return Object.entries(intent)
    .filter(([key]) => /instanceIds?$/i.test(key))
    .flatMap(([, value]) => value)
    .filter((id): id is string => typeof id === 'string' && isCard(id))
}

function readOutcome(
  events: Outcomes[number]['ev']
): Pick<Action, 'battle' | 'lifeLeft' | 'ko'> {
  const of = (type: string) => events.filter((event) => event.type === type)
  const battle = battleSchema.safeParse(of('BATTLE_RESOLVED')[0])
  const lifeLeft = of('LIFE_LOST').at(-1)?.remaining
  const ko = of('CARD_KO').flatMap(({ code }) =>
    typeof code === 'string' ? code : []
  )
  return {
    ...(battle.success && {
      battle: {
        attacker: battle.data.attackerPower,
        defender: battle.data.defenderPower,
        won: battle.data.attackerWon,
      },
    }),
    ...(typeof lifeLeft === 'number' && { lifeLeft }),
    ...(ko.length > 0 && { ko }),
  }
}

function readActions(
  intents: Intent[],
  outcomes: Outcomes,
  codeOf: (id: string, step: number) => string,
  viewAt: (step: number) => ChoiceView | undefined
) {
  let turn = 1
  let fight: [string, string] | undefined
  const fights: (typeof fight)[] = [undefined]
  const actions = intents.map((intent, step): Action => {
    const { type, player } = intent
    const { targetInstanceId: target } = intent
    const names = idsIn(intent)
    const action: Action = {
      player,
      type,
      turn,
      ...readOutcome(outcomes[step]?.ev ?? []),
    }
    const hasTarget =
      typeof target === 'string' &&
      (type === 'declareAttack' || type === 'giveDon')
    const cards = hasTarget ? names.filter((id) => id !== target) : names
    if (cards.length) action.cards = cards.map((id) => codeOf(id, step))
    if (hasTarget) action.target = codeOf(target, step)
    const choice = readChoice(intent, names, viewAt(step), (id) =>
      codeOf(id, step)
    )
    if (choice) action.choice = choice
    const answer = [intent.goFirst, intent.keep, intent.pay, intent.activate]
    const yes = answer.find((value) => typeof value === 'boolean')
    if (typeof yes === 'boolean') action.yes = yes
    const amount = intent.amount ?? intent.optionIndex
    if (typeof amount === 'number') action.amount = amount

    if (type === 'declareAttack' && hasTarget && cards[0])
      fight = [cards[0], target]
    else if (type === 'declareBlocker' && fight && cards[0])
      fight = [fight[0], cards[0]]
    else if (type === 'resolveBattle' || type === 'endTurn') fight = undefined
    fights.push(fight)
    if (type === 'endTurn') turn += 1
    return action
  })
  return { actions, fights }
}

function build({ start: { record }, states, outcomes }: Socket): Replay {
  const steps = [...states.keys()].sort((a, b) => a - b)
  const pool: Replay['pool'] = []
  const places = new Map<string, number>()
  const place = (pieces: ReplayPiece[]) => {
    const key = JSON.stringify(pieces)
    const known = places.get(key)
    if (known !== undefined) return known
    places.set(key, pool.length)
    return pool.push(pieces) - 1
  }

  const codeOf = (id: string, step: number) => {
    // A card can get a new id later, so the nearest moment knows best.
    const nearest = steps
      .filter((other) => states.get(other)?.view.instances[id])
      .sort((a, b) => Math.abs(a - step) - Math.abs(b - step))[0]
    return states.get(nearest)?.view.instances[id].code ?? ''
  }
  const { actions, fights } = readActions(
    record.intents,
    outcomes,
    codeOf,
    (step) => states.get(step)?.view
  )

  const frames = steps.map((step): Frame => {
    const { view, offers } = states.get(step) as State
    const piece = (id: string): ReplayPiece => {
      const card = view.instances[id]
      const power = offers?.facts[id]?.p
      return {
        id,
        code: card?.code ?? '',
        ...(card && card.orientation !== 'active' && { rested: true }),
        ...(card?.attachedDon.length && { don: card.attachedDon.length }),
        ...(power !== undefined && { power }),
      }
    }
    const side = (seat: Seat): SideFrame => {
      const player = view.players[seat]
      const zones = {
        leader: [player.leaderInstanceId],
        characters: player.characters,
        stage: player.stage ? [player.stage] : [],
        hand: player.hand,
        life: player.life,
        trash: player.trash,
      }
      const active = player.costArea.filter(
        (id) => view.instances[id]?.orientation === 'active'
      ).length
      return {
        zones: ZONES.map((zone) => place(zones[zone].map(piece))),
        don: active,
        restedDon: player.costArea.length - active,
        deck: player.deck.length,
      }
    }
    const fight = fights[step]
    return {
      step,
      turn: view.turnNumber,
      turnPlayer: view.turnPlayer,
      sides: [side(0), side(1)],
      ...(fight && { fight }),
    }
  })

  const deck = ({ leader, deck: list }: (typeof record.decks)[0]) => {
    const cards: ReplayDeck['cards'] = {}
    for (const code of list) cards[code] = (cards[code] ?? 0) + 1
    return { leader, cards }
  }
  return {
    v: 1,
    seat: 0,
    first: record.firstPlayer,
    winner: record.result?.winner ?? null,
    decks: [deck(record.decks[0]), deck(record.decks[1])],
    actions,
    frames,
    pool,
  }
}

/** The page tells who plays and from which side the user watches. */
function readPage(texts: string[], matchId: string) {
  for (const text of texts) {
    if (!text.includes(matchId) || !text.includes('playerNames')) continue
    // The page keeps its data as JSON inside a string.
    const plain = text.replaceAll('\\"', '"')
    const names = parseJson(
      plain.match(/"playerNames":(\[[^\]]*\])/)?.[1] ?? ''
    )
    const parsed = z.tuple([z.string(), z.string()]).safeParse(names)
    const seat = plain.match(/"viewSeat":([01])/)?.[1]
    return {
      names: parsed.success ? parsed.data : undefined,
      seat: seat === '1' ? (1 as const) : (0 as const),
    }
  }
  return undefined
}

/** Reads a replay from a HAR file that Chrome saved. */
export function readHar(text: string): ImportedReplay {
  const har = harSchema.safeParse(parseJson(text))
  if (!har.success)
    throw new ReplayFileError('ไฟล์นี้ไม่ใช่ไฟล์ HAR ที่บันทึกจาก Chrome')
  const { entries } = har.data.log
  const sockets = entries.flatMap((entry) =>
    readSocket(entry._webSocketMessages ?? [])
  )
  if (sockets.length === 0)
    throw new ReplayFileError(
      'ไม่พบรีเพลย์ในไฟล์ เปิด DevTools ก่อนแล้วรีเฟรชหน้ารีเพลย์ จึงค่อยบันทึกไฟล์'
    )
  // The page opens a new connection after a lost one, for the same game.
  const games = new Map<string, Socket>()
  for (const socket of sockets) {
    const known = games.get(socket.start.id)
    if (known)
      socket.states.forEach((state, step) => known.states.set(step, state))
    else games.set(socket.start.id, socket)
  }
  const [game] = [...games.values()].sort(
    (a, b) => b.states.size - a.states.size
  )
  if (game.states.size === 0)
    throw new ReplayFileError(
      'พบรีเพลย์แต่ยังไม่มีกระดาน กดเล่นรีเพลย์จนจบก่อน แล้วบันทึกไฟล์ใหม่'
    )
  // The page shows DON!! cards given one after the other as a single moment.
  const missing = game.start.record.intents.filter(
    ({ type }, i) => type !== 'giveDon' && !game.states.has(i + 1)
  ).length
  const page = readPage(
    entries.flatMap((entry) => entry.response?.content?.text ?? []),
    game.start.id
  )
  return {
    matchId: game.start.id,
    replay: { ...build(game), seat: page?.seat ?? 0 },
    names: page?.names ?? ['', ''],
    missing,
  }
}
