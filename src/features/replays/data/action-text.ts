import { type Cards } from '@/features/lethal/data/card-rules'
import { type Action, type ChoiceZone, type Replay } from './replay'

export const zoneName: Record<ChoiceZone, string> = {
  deck: 'เด็ค',
  trash: 'แทรช',
  hand: 'มือ',
  life: 'ไลฟ์',
}

/** Steps of the rules that say nothing about how the game was played. */
const QUIET = new Set(['declareCounter', 'resolveBattle', 'chooseEffectOrder'])

const isQuiet = ({ type, cards, yes, battle, lifeLeft, ko }: Action) =>
  (QUIET.has(type) && !battle && !ko && lifeLeft === undefined) ||
  (type === 'declareBlocker' && !cards?.length) ||
  // Nothing was paid, so nothing happened.
  (type === 'resolveActivationCost' && yes === false)

export type Played = {
  action: Action
  /** The step that the action leads to. */
  step: number
}

/** What is worth telling. DON!! cards given one by one are told at once. */
export function playedActions(
  replay: Replay,
  isWanted: (played: Played) => boolean
): Played[] {
  const told: Played[] = []
  replay.actions.forEach((action, i) => {
    const played = { action, step: i + 1 }
    if (isQuiet(action) || !isWanted(played)) return
    const last = told.at(-1)
    if (
      last?.step === i &&
      action.type === 'giveDon' &&
      last.action.type === 'giveDon' &&
      last.action.target === action.target
    )
      told[told.length - 1] = {
        action: { ...action, amount: (last.action.amount ?? 1) + 1 },
        step: played.step,
      }
    else told.push(played)
  })
  return told
}

/** What is done between the moment before this one and this one. */
export function actionsBefore(replay: Replay, index: number): Action[] {
  const from = index > 0 ? replay.frames[index - 1].step : 0
  const to = replay.frames[index].step
  return playedActions(replay, ({ step }) => step > from && step <= to).map(
    ({ action }) => action
  )
}

/** One action in Thai, with what came of it. Card names come from `name`. */
export function actionText(
  action: Action,
  name: (code: string) => string
): string {
  const { battle, lifeLeft, ko } = action
  return [
    battle
      ? `ผลการตี ${battle.attacker} ต่อ ${battle.defender} ${battle.won ? 'ตีเข้า' : 'ตีไม่เข้า'}`
      : doneText(action, name),
    ...(lifeLeft === undefined ? [] : [`ไลฟ์เหลือ ${lifeLeft}`]),
    ...(ko ? [`KO ${ko.map(name).join(', ')}`] : []),
  ].join(' ')
}

function doneText(
  { type, cards = [], target = '', yes, amount, choice }: Action,
  name: (code: string) => string
): string {
  const list = cards.map(name).join(', ')
  const withList = (text: string) => (list ? `${text} ${list}` : text)
  switch (type) {
    case 'chooseTurnOrder':
      return yes ? 'เลือกเล่นก่อน' : 'เลือกเล่นหลัง'
    case 'mulligan':
      return yes ? 'เก็บมือแรก' : 'เปลี่ยนมือแรก'
    case 'endTurn':
      return 'จบเทิร์น'
    case 'playCharacter':
      return withList('ลงตัวละคร')
    case 'playStage':
      return withList('ลงสเตจ')
    case 'playEvent':
      return withList('ใช้อีเวนต์')
    case 'declareAttack':
      return `${list} ตี ${name(target)}`
    case 'declareBlocker':
      return withList('บล็อกด้วย')
    case 'playCounter':
      return withList('เคาน์เตอร์ด้วย')
    case 'giveDon':
      return `ติด DON!! ${amount ?? 1} ใบให้ ${name(target)}`
    case 'activateAbility': {
      const [source = '', ...cost] = cards.map(name)
      return `ใช้ความสามารถของ ${source}${cost.length ? ` โดยจ่าย ${cost.join(', ')}` : ''}`
    }
    case 'resolveActivationCost':
      return withList('จ่ายค่าใช้ความสามารถ')
    case 'chooseTargets':
      return list ? `เลือกเป้า ${list}` : 'ไม่เลือกเป้า'
    case 'chooseMode':
      return `เลือกเอฟเฟกต์ข้อ ${(amount ?? 0) + 1}`
    case 'resolveDeckSearch':
    case 'resolveDeckLook': {
      // A search can also go through the trash.
      const from = zoneName[choice?.from ?? 'deck']
      return list ? `เลือกจาก${from} ${list}` : `ไม่เลือกการ์ดจาก${from}`
    }
    case 'resolveDiscard':
      return withList('ทิ้ง')
    case 'resolveHandPlay':
      return list ? `ลงจากมือด้วยเอฟเฟกต์ ${list}` : 'ไม่ลงการ์ดจากมือ'
    case 'resolveEffectPlayRoom':
      return withList('ทิ้งเพื่อเปิดที่ว่าง')
    case 'resolveLifeTrigger':
      return yes ? 'ใช้ทริกเกอร์' : 'ไม่ใช้ทริกเกอร์'
    case 'resolveSelfReturnDon':
      return 'คืน DON!! เข้าเด็ค DON!!'
    case 'resolveDonChoice':
      return `เลือก DON!! ${amount ?? 0} ใบ`
    default:
      return withList(type)
  }
}

export const cardName = (cards: Cards) => (code: string) =>
  code ? (cards.get(code)?.name ?? code) : 'การ์ดไม่ระบุ'
