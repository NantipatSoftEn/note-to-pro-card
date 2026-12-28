import { type Cards } from '@/features/lethal/data/card-rules'
import { type Action } from './replay'

/** Steps of the rules that say nothing about how the game was played. */
const QUIET = new Set(['declareCounter', 'resolveBattle', 'chooseEffectOrder'])

export const isQuiet = ({ type, cards, yes }: Action) =>
  QUIET.has(type) ||
  (type === 'declareBlocker' && !cards?.length) ||
  // Nothing was paid, so nothing happened.
  (type === 'resolveActivationCost' && yes === false)

/** One action in Thai. Card names come from `name`. */
export function actionText(
  { type, cards = [], target = '', yes, amount }: Action,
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
      return `ติด DON!! ให้ ${name(target)}`
    case 'activateAbility':
      return withList('ใช้ความสามารถของ')
    case 'resolveActivationCost':
      return withList('จ่ายค่าใช้ความสามารถ')
    case 'chooseTargets':
      return list ? `เลือกเป้า ${list}` : 'ไม่เลือกเป้า'
    case 'chooseMode':
      return `เลือกเอฟเฟกต์ข้อ ${(amount ?? 0) + 1}`
    case 'resolveDeckSearch':
    case 'resolveDeckLook':
      return list ? `เลือกจากเด็ค ${list}` : 'ไม่เลือกการ์ดจากเด็ค'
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
