import { type Card } from './card'

type Kind = {
  label: string
  /** Matches one clause of an effect that does this. */
  test: RegExp
  /** Drops a clause that matches but does something else. */
  not?: RegExp
}

/**
 * What an effect can do, in the order of the filter. Some card texts lost the
 * minus sign, so "-2000 power" can also read "2000 power".
 */
const KINDS = {
  draw: {
    label: 'จั่วการ์ด',
    test: /\bdraw (\d|a card|cards|up to)/i,
    not: /\b(when|if) you draw|opponent (may )?draw|cannot draw/i,
  },
  search: {
    label: 'ค้นหาการ์ดจากเด็ค',
    test: /\badd\b.*\bto your hand/i,
    not: /\badd\b.*(life|from your trash|this card|this character).*hand|cannot add/i,
  },
  deckLook: {
    label: 'ดูและจัดลำดับบนเด็ค',
    test: /\bplace (it|them|the rest) at the top\b.*\bdeck/i,
  },
  discard: {
    label: 'ทิ้งการ์ดบนมือ (เราหรือคู่แข่ง)',
    test: /\btrash(es)? .*\bfrom (your|their|your opponent's)( or [\w' ]+)? hands?|\b(opponent|they)\b.*\b(places?|returns?)\b.*\b(from|in) their hand/i,
    not: /\bwhen .*trashed/i,
  },
  mill: {
    label: 'ทิ้งการ์ดจากเด็ค',
    test: /\btrash(es)? .*from the top of (your|their|your opponent's) deck|\btrash the rest|from the top of your deck and trash/i,
  },
  salvage: {
    label: 'เก็บการ์ดจากแทรชขึ้นมือ',
    test: /\badd\b.*from your trash to your hand/i,
  },
  play: {
    label: 'ลงการ์ดด้วยเอฟเฟกต์',
    test: /\bplay[ -](up to|\d|that card|this (card|character)|it\b|the (revealed|selected))/i,
    not: /\b(when|if) you play|cannot play/i,
  },
  ko: {
    label: 'K.O. ตัวละคร',
    test: /\bKO (?!'d)/i,
    not: /\bwhen (you|your|this)[^,]*\bKO [^,]*$/i,
  },
  trash: {
    label: 'ส่งตัวละครคู่แข่งลงแทรช',
    test: /\btrash (up to )?(\d+|all) of your opponent's [^,]*characters?/i,
  },
  bottom: {
    label: 'ส่งตัวละครลงใต้กองเด็ค',
    test: /\b(place|return)\b(?:(?!the rest|from (your|their) (hand|trash)|revealed).)*\bcharacters?\b(?:(?!the rest|from (your|their) (hand|trash)).)*\bbottom of .*deck/i,
  },
  bounce: {
    label: 'เด้งตัวละครกลับมือ',
    test: /\breturns?\b.*\b(characters?|it)\b.*\bhand/i,
    not: /from your trash|when .*returned/i,
  },
  toLife: {
    label: 'ส่งตัวละครเข้าไลฟ์',
    test: /\b(add|place)\b.*\bcharacters?\b.*\bto the (top|bottom)[^.]*life/i,
    not: /from your (hand|trash|deck)|character card/i,
  },
  minusPower: {
    label: 'ลดพลังคู่แข่ง',
    test: /\bgive\b.*\b(opponent's|up to \d+ characters?)\b.*[ −–-]\d+ power|\bset the power of\b.*\bopponent's/i,
  },
  minusCost: {
    label: 'ลดคอสต์ตัวละครคู่แข่ง',
    test: /\bgive\b.*\bopponent's\b.*[ −–-]\d+ cost|\bset the cost of\b.*\bopponent's/i,
  },
  plusPower: {
    label: 'เพิ่มพลัง',
    test: /\+\d+ power|\byour\b.*\bbase power becomes/i,
  },
  plusCost: { label: 'เพิ่มคอสต์ตัวละคร', test: /\+\d+ cost/i },
  cheaper: {
    label: 'ลงการ์ดถูกลง',
    test: /\bin your hand [−–-]?\d+ cost|\bcost will be reduced|\bcost of playing\b.*\breduced/i,
  },
  rest: {
    label: 'จับคู่แข่งนอน (rest)',
    test: /\brest (up to )?(\d+|all|a total|one)[^,]*\bopponent's/i,
  },
  freeze: {
    label: 'ห้ามคู่แข่งตั้งการ์ด',
    test: /will not become active/i,
    not: /in your next/i,
  },
  noAttack: {
    label: 'ห้ามคู่แข่งโจมตี',
    test: /\bopponent\b.*\bcannot (attack|be rested)|\bthe selected characters? cannot attack/i,
  },
  noBlock: {
    label: 'ห้ามคู่แข่งบล็อก',
    test: /cannot activate .*\bblocker\b|\bblocker\b.*cannot be activated/i,
  },
  attackActive: {
    label: 'โจมตีตัวละครที่ตั้งอยู่ได้',
    test: /\battack\b.*\bactive characters/i,
  },
  negate: { label: 'ลบล้างเอฟเฟกต์', test: /\bnegate/i },
  protect: {
    label: 'กันถูก K.O. หรือออกจากสนาม',
    test: /cannot be (KO|removed)|would be (KO|removed)/i,
    not: /opponent's characters? (would|cannot)/i,
  },
  stand: {
    label: 'ตั้งลีดเดอร์หรือตัวละคร',
    test: /\bset (?:(?!DON!!).)*\b(characters?|leader|cards?)\b.*\bactive/i,
  },
  donActive: {
    label: 'ตั้ง DON!!',
    test: /\bset\b.*\bDON!!.*\bactive/i,
    not: /DON!! deck|cannot set/i,
  },
  donAdd: {
    label: 'เพิ่ม DON!! จากเด็ค DON!!',
    test: /\badd\b.*(from your DON!! deck|additional DON!!)/i,
  },
  donReturn: {
    label: 'คืน DON!! กลับเด็ค DON!!',
    test: /\bDON!! ?[-−–]?\d|\breturns?\b.*DON!!.*to (your|their) DON!! deck/i,
    not: /\bwhen .*returned/i,
  },
  donGive: {
    label: 'ติด DON!! ให้การ์ด',
    test: /\bgive\b.*\bDON!! card/i,
    not: /\d+ power during\b.*\bDON!! card/i,
  },
  lifeAdd: {
    label: 'เพิ่มไลฟ์',
    test: /\badd\b.*\bto (the top|the bottom|the top or bottom) of your life/i,
  },
  lifeTake: {
    label: 'เอาไลฟ์ขึ้นมือ',
    test: /\badds?\b.*\blife\b.*\bto (your|the owner's|their) hand/i,
    not: /cannot add/i,
  },
  lifeTrash: {
    label: 'ทิ้งไลฟ์',
    test: /\btrash(es)? (up to|\d|all)(?:(?!\badd\b|\bhand\b).)*\blife\b/i,
  },
  lifeLook: { label: 'ดูไลฟ์', test: /\blook at\b.*\blife\b/i },
} satisfies Record<string, Kind>

export type EffectKind = keyof typeof KINDS
export const EFFECT_KINDS = Object.keys(KINDS) as EffectKind[]
export const effectKindLabel = (kind: string): string =>
  KINDS[kind as EffectKind]?.label ?? kind

/** The effect without reminder text, cut into clauses. */
const clauses = (effect: string): string[] =>
  effect
    .replace(/’/g, "'")
    .replace(/\([^()]*\)/g, ' ')
    // How many DON!! cards the effect needs, not something it does.
    .replace(/\[DON!! x\d+\]/gi, ' ')
    .replace(/K\.O\.?/g, 'KO')
    // Names such as [Monkey.D.Luffy] have dots that do not end a clause.
    .replace(/\[[^\]]*\]|"[^"]*"/g, (name) => name.replace(/[.:]/g, ' '))
    .split(/[.;:•\n]/)

const known = new Map<string, EffectKind[]>()

/** What the card's effect can do. Empty when the effect is not known. */
export function effectKinds({ effect }: Pick<Card, 'effect'>): EffectKind[] {
  if (!effect) return []
  let kinds = known.get(effect)
  if (!kinds) {
    const parts = clauses(effect)
    kinds = EFFECT_KINDS.filter((key) => {
      const { test, not }: Kind = KINDS[key]
      return parts.some((part) => test.test(part) && !not?.test(part))
    })
    known.set(effect, kinds)
  }
  return kinds
}
