/** A short made-up game as Chrome saves it, for the tests. */

const instance = (code: string, part: object = {}) => ({
  code,
  orientation: 'active',
  attachedDon: [],
  ...part,
})

type Player = {
  leaderInstanceId: string
  deck: string[]
  hand: string[]
  characters: string[]
  stage: string | null
  trash: string[]
  life: string[]
  costArea: string[]
}

const instances = {
  'p0-leader': instance('XX01-001'),
  'p1-leader': instance('XX01-004'),
  'p0-c50': instance('XX01-002'),
  'p0-c51': instance('XX01-003'),
  'p1-c0': instance('XX01-003'),
  'p1-c1': instance('XX01-002'),
  'p0-don0': instance('DON'),
  'p1-don0': instance('DON'),
}
const mine: Player = {
  leaderInstanceId: 'p0-leader',
  deck: ['p0-c60'],
  hand: ['p0-c50'],
  characters: [],
  stage: null,
  trash: [],
  life: ['p0-c51'],
  costArea: ['p0-don0'],
}
const theirs: Player = {
  leaderInstanceId: 'p1-leader',
  deck: [],
  hand: ['p1-c0'],
  characters: [],
  stage: null,
  trash: [],
  life: ['p1-c1'],
  costArea: [],
}

const intents = [
  { type: 'mulligan', player: 0, keep: true },
  { type: 'playCharacter', player: 0, cardInstanceId: 'p0-c50' },
  {
    type: 'giveDon',
    player: 0,
    donInstanceId: 'p0-don0',
    targetInstanceId: 'p0-leader',
  },
  {
    type: 'declareAttack',
    player: 0,
    attackerInstanceId: 'p0-leader',
    targetInstanceId: 'p1-leader',
  },
  { type: 'declareBlocker', player: 1, blockerInstanceId: null },
  { type: 'playCounter', player: 1, cardInstanceId: 'p1-c0' },
  { type: 'resolveBattle', player: 0 },
  { type: 'endTurn', player: 0 },
]

const played = { ...mine, hand: [], characters: ['p0-c50'] }
const given = {
  ...instances,
  'p0-leader': instance('XX01-001', { attachedDon: ['p0-don0'] }),
}
const boards = [
  { players: { 0: mine, 1: theirs }, instances },
  { players: { 0: mine, 1: theirs }, instances },
  { players: { 0: played, 1: theirs }, instances },
  { players: { 0: { ...played, costArea: [] }, 1: theirs }, instances: given },
  // Step 4 is missing, as when the user skipped it.
  undefined,
  { players: { 0: { ...played, costArea: [] }, 1: theirs }, instances: given },
  {
    players: {
      0: { ...played, costArea: [] },
      1: { ...theirs, hand: [], trash: ['p1-c0'] },
    },
    instances: given,
  },
  {
    players: {
      0: { ...played, costArea: [] },
      1: { ...theirs, hand: [], trash: ['p1-c0'] },
    },
    instances: {
      ...given,
      'p0-leader': instance('XX01-001', {
        orientation: 'rested',
        attachedDon: ['p0-don0'],
      }),
    },
  },
  {
    players: {
      0: { ...played, costArea: [] },
      1: { ...theirs, hand: [], trash: ['p1-c0'], costArea: ['p1-don0'] },
    },
    instances: given,
    turnNumber: 2,
    turnPlayer: 1,
  },
]

const socketMessages = [
  {
    t: 'replay',
    ticket: {
      id: 'game-1',
      userId: 'secret-user',
      record: {
        decks: {
          0: { leader: 'XX01-001', deck: ['XX01-002', 'XX01-002', 'XX01-003'] },
          1: { leader: 'XX01-004', deck: ['XX01-003', 'XX01-002'] },
        },
        firstPlayer: 0,
        intents,
        result: { kind: 'win', winner: 1 },
      },
    },
    sig: 'secret-signature',
  },
  { t: 'pong' },
  {
    t: 'replayInfo',
    pack: {
      steps: intents.map(({ type }) => ({
        ev:
          type === 'resolveBattle'
            ? [
                {
                  type: 'BATTLE_RESOLVED',
                  attackerPower: 6000,
                  defenderPower: 7000,
                  attackerWon: false,
                },
              ]
            : [],
      })),
    },
  },
  ...boards.flatMap((board, step) =>
    board
      ? [
          { t: 'rp', step, reqId: step + 1 },
          {
            t: 'state',
            reqId: step + 1,
            view: { turnNumber: 1, turnPlayer: 0, ...board },
            // The leader is shown with its DON!! card.
            offers: { facts: { 'p0-leader': { p: step > 2 ? 6000 : 5000 } } },
          },
        ]
      : []
  ),
]

const page = `self.__next_f.push([1,${JSON.stringify(
  '{"matchId":"game-1","playerNames":["Me","Rival"],"viewSeat":0}'
)}])`

export const sampleHar = (messages: unknown[] = socketMessages) =>
  JSON.stringify({
    log: {
      entries: [
        { response: { content: { text: page } } },
        {
          response: { content: {} },
          _webSocketMessages: messages.map((message) => ({
            type: 'receive',
            data: JSON.stringify(message),
          })),
        },
      ],
    },
  })
export const sampleMessages = socketMessages
