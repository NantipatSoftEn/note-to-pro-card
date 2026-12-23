import { PHRASES } from './effect-thai-phrases'
import { isTrait } from './thai'

/**
 * Explains English effect text in short Thai. It recognises common wording and
 * writes its own summary of what happens. A sentence it does not recognise is
 * returned untranslated and marked, never guessed.
 */
export type EffectLine = { text: string; translated: boolean }
export type EffectBlock = { tags: string[]; lines: EffectLine[] }

const TIMINGS: Record<string, string> = {
  'on play': 'เมื่อลงสนาม',
  'when attacking': 'เมื่อโจมตี',
  'activate: main': 'กดใช้ในเมนเฟส',
  main: 'ใช้ในเมนเฟส',
  counter: 'ใช้ตอนเคาน์เตอร์',
  trigger: 'ทริกเกอร์จากไลฟ์',
  'on k.o.': 'เมื่อถูก K.O.',
  'on block': 'เมื่อบล็อก',
  'once per turn': 'เทิร์นละครั้ง',
  'your turn': 'ในเทิร์นเรา',
  "opponent's turn": 'ในเทิร์นคู่แข่ง',
  'end of your turn': 'จบเทิร์นเรา',
  "end of your opponent's turn": 'จบเทิร์นคู่แข่ง',
  "on your opponent's attack": 'เมื่อคู่แข่งโจมตี',
}

const KEYWORDS: Record<string, string> = {
  blocker: 'บล็อกเกอร์: นอนการ์ดนี้เพื่อรับการโจมตีแทนได้',
  rush: 'รัช: โจมตีได้ทันทีในเทิร์นที่ลง',
  'rush: character': 'รัช (ตัวละคร): เทิร์นที่ลงโจมตีตัวละครได้ทันที',
  'rush character': 'รัช (ตัวละคร): เทิร์นที่ลงโจมตีตัวละครได้ทันที',
  'double attack': 'ดับเบิลแอทแทค: โจมตีลีดเดอร์เข้าแล้วทำ 2 ดาเมจ',
  banish: 'แบนิช: ไลฟ์ที่โดนตีลงแทรชเลย และไม่ได้ใช้ทริกเกอร์',
  unblockable: 'บล็อกไม่ได้: คู่แข่งใช้บล็อกเกอร์รับไม่ได้',
}

const normaliseTag = (tag: string) =>
  tag
    .toLowerCase()
    .replace(/[’]/g, "'")
    .replace(/\s*:\s*/g, ': ')
    .trim()

function timingLabel(tag: string): string | undefined {
  const don = tag.match(/^DON!!\s*[x×]\s*(\d+)$/i)
  if (don) return `ติด DON!! ${don[1]} ใบ`
  return TIMINGS[normaliseTag(tag)]
}

export type TagKind = 'timing' | 'keyword' | 'don' | 'counter' | 'trigger'

const KEYWORD_TAGS = new Set(
  Object.values(KEYWORDS).map((keyword) => keyword.split(': ')[0])
)

/** What a Thai tag stands for, which decides its colour. */
export function tagKind(tag: string): TagKind {
  if (tag.startsWith('ติด DON!!')) return 'don'
  if (tag === TIMINGS.counter) return 'counter'
  if (tag === TIMINGS.trigger) return 'trigger'
  return KEYWORD_TAGS.has(tag) ? 'keyword' : 'timing'
}

const DURATIONS: [RegExp, string][] = [
  [/ at the end of this turn$/i, 'ตอนจบเทิร์นนี้'],
  [/ during this turn$/i, 'ในเทิร์นนี้'],
  [/ during this battle$/i, 'ในแบทเทิลนี้'],
  [/ until the start of your next turn$/i, 'จนถึงต้นเทิร์นหน้าของเรา'],
  [/ until the end of your next turn$/i, 'จนจบเทิร์นหน้าของเรา'],
  [
    / until the end of your opponent's next (?:turn|End Phase)$/i,
    'จนจบเทิร์นหน้าของคู่แข่ง',
  ],
]

const COLORS: Record<string, string> = {
  red: 'สีแดง',
  green: 'สีเขียว',
  blue: 'สีน้ำเงิน',
  purple: 'สีม่วง',
  black: 'สีดำ',
  yellow: 'สีเหลือง',
}

const atMost = (value: string, word: string | undefined) =>
  value +
  (word === 'less' ? ' หรือต่ำกว่า' : word === 'more' ? ' หรือสูงกว่า' : '')

/** "Slash" and the like. Some source texts lost the name of the attribute. */
const ATTRIBUTE = String.raw`(?:[("{[](\w+)[)"}\]] )?attribute`
const attribute = (name: string | undefined) =>
  `คุณสมบัติ ${name ?? 'ตามที่ระบุบนการ์ด'}`

const whose = (word: string) =>
  /^your$/i.test(word)
    ? 'เรา'
    : /^the owner's$/i.test(word)
      ? 'เจ้าของ'
      : 'คู่แข่ง'

const PLACES: Record<string, string> = {
  hand: 'มือ',
  trash: 'แทรช',
  deck: 'เด็ค',
  field: 'สนาม',
  'hand or trash': 'มือหรือแทรช',
  'hand or field': 'มือหรือสนาม',
  'deck or trash': 'เด็คหรือแทรช',
}

const SUFFIXES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [
    / with a (base )?cost of (\d+)(?: or (less|more))?$/i,
    (m) => `คอสต์${m[1] ? 'ตั้งต้น' : ''} ${atMost(m[2], m[3])}`,
  ],
  [
    / with a (base )?cost of (\d+) (to|or) (\d+)$/i,
    (m) =>
      `คอสต์${m[1] ? 'ตั้งต้น' : ''} ${m[2]} ${m[3] === 'to' ? 'ถึง' : 'หรือ'} ${m[4]}`,
  ],
  [
    / with (?:a )?(\d+) (base )?power(?: or (less|more))?$/i,
    (m) => `พลัง${m[2] ? 'ตั้งต้น' : ''} ${atMost(m[1], m[3])}`,
  ],
  [
    / with a (base )?power of (\d+)(?: or (less|more))?$/i,
    (m) => `พลัง${m[1] ? 'ตั้งต้น' : ''} ${atMost(m[2], m[3])}`,
  ],
  [
    / (?:with|that has) (\d+) or (less|more) power$/i,
    (m) => `พลัง ${atMost(m[1], m[2])}`,
  ],
  [
    / that has (\d+) power or (less|more)$/i,
    (m) => `พลัง ${atMost(m[1], m[2])}`,
  ],
  [/ with (\d+) to (\d+) power$/i, (m) => `พลัง ${m[1]} ถึง ${m[2]}`],
  [
    / with a total (cost|power) of (\d+) or less$/i,
    (m) =>
      `${m[1].toLowerCase() === 'cost' ? 'คอสต์' : 'พลัง'}รวมกันไม่เกิน ${m[2]}`,
  ],
  [
    / with a cost equal to or less than the number of (your|your opponent's) Life cards$/i,
    (m) => `คอสต์ไม่เกินจำนวนไลฟ์${whose(m[1])}`,
  ],
  [
    / with a cost equal to or less than your number of Life cards$/i,
    () => 'คอสต์ไม่เกินจำนวนไลฟ์เรา',
  ],
  [
    / with a cost equal to or less than the total of your and your opponent's Life cards$/i,
    () => 'คอสต์ไม่เกินไลฟ์ของสองฝ่ายรวมกัน',
  ],
  [
    / with a cost equal to or less than the number of DON!! cards on (your|your opponent's) field$/i,
    (m) => `คอสต์ไม่เกินจำนวน DON!! บนสนาม${whose(m[1])}`,
  ],
  [
    / with a type including [{"[]([^}"\]]+)[}"\]]$/i,
    (m) => `ประเภทที่มีคำว่า ${m[1]}`,
  ],
  [
    / with both the [{["]([^}"\]]+)[}"\]] and [{["]([^}"\]]+)[}"\]] types$/i,
    (m) => `ประเภท ${m[1]} และ ${m[2]} ทั้งคู่`,
  ],
  [/ with the [{["]([^}"\]]+)[}"\]] type$/i, (m) => `ประเภท ${m[1]}`],
  [
    / with the [("](\w+)[)"] or [("](\w+)[)"] attribute$/i,
    (m) => `คุณสมบัติ ${m[1]} หรือ ${m[2]}`,
  ],
  [
    new RegExp(` with(out)? the ${ATTRIBUTE}$`, 'i'),
    (m) => `${m[1] ? 'ไม่มี' : ''}${attribute(m[2])}`,
  ],
  [/ with no base effect$/i, () => 'ไม่มีเอฟเฟกต์ตั้งต้น'],
  [/ with different card names$/i, () => 'ชื่อการ์ดไม่ซ้ำกัน'],
  [/ with a different card name$/i, () => 'ชื่อการ์ดไม่ซ้ำกัน'],
  [/ with a DON!! card given$/i, () => 'มี DON!! ติดอยู่'],
  [
    / (?:with|that has) (\d+) or more DON!! cards given$/i,
    (m) => `มี DON!! ติดอยู่ ${m[1]} ใบขึ้นไป`,
  ],
  [/ without a Counter$/i, () => 'ไม่มีเคาน์เตอร์'],
  [/ without \[Blocker\]$/i, () => 'ไม่มีบล็อกเกอร์'],
  [
    / without a \[When Attacking\] effect$/i,
    () => 'ไม่มีเอฟเฟกต์ "เมื่อโจมตี"',
  ],
  [/(?: with| and) a (?:\[Trigger\]|Trigger)$/i, () => 'มีทริกเกอร์'],
  [
    / that is a different color than the returned Character$/i,
    () => 'คนละสีกับตัวละครที่เด้งกลับ',
  ],
  [
    / with the same card name as the trashed card$/i,
    () => 'ชื่อเดียวกับการ์ดที่ทิ้ง',
  ],
  [
    / other than (?:your )?["[]([^\]"]+)[\]"](?: Characters?)?$/i,
    (m) => `ยกเว้น ${m[1]}`,
  ],
  [/ (?:other than|except) this (?:Character|card)$/i, () => 'ยกเว้นใบนี้'],
  [
    / (from|in|on) (your|your opponent's|their|the owner's) (hand or trash|hand or field|deck or trash|hand|trash|deck|field)$/i,
    (m) =>
      `${/^from$/i.test(m[1]) && !/field/i.test(m[3]) ? 'จาก' : m[3] === 'hand' || /field/i.test(m[3]) ? 'บน' : 'ใน'}${PLACES[m[3].toLowerCase()]}${whose(m[2])}`,
  ],
]

const NOUNS: [RegExp, string][] = [
  [
    /^Leaders?(?: cards?)? (?:or|and) Characters?(?: cards?)?$/i,
    'ลีดเดอร์หรือตัวละคร',
  ],
  [/^Leader or 1 of your Characters$/i, 'ลีดเดอร์หรือตัวละคร 1 ใบ'],
  [/^Leader or Stage cards?$/i, 'ลีดเดอร์หรือสเตจ'],
  [/^Characters? or Stages?(?: cards?)?$/i, 'ตัวละครหรือสเตจ'],
  [/^Events? or Stages?(?: cards?)?$/i, 'อีเวนต์หรือสเตจ'],
  [/^Life cards?$/i, 'ไลฟ์'],
  [/^Leaders?(?: cards?)?$/i, 'ลีดเดอร์'],
  [/^Characters?(?: cards?)?$/i, 'ตัวละคร'],
  [/^Events?(?: cards?)?$/i, 'อีเวนต์'],
  [/^Stages?(?: cards?)?$/i, 'สเตจ'],
  [/^DON!! cards?$/i, 'DON!!'],
  [/^cards?$/i, 'การ์ด'],
]

const SELF: Record<string, string> = {
  it: 'ใบนั้น',
  them: 'การ์ดเหล่านั้น',
  'this character': 'ตัวละครนี้',
  'this character card': 'ตัวละครนี้',
  'this leader': 'ลีดเดอร์นี้',
  'this stage': 'สเตจนี้',
  'this card': 'การ์ดนี้',
  'this character card from your trash': 'ตัวละครนี้จากแทรช',
  'this card in your hand': 'การ์ดใบนี้บนมือ',
  'that card': 'การ์ดใบนั้น',
  'that character': 'ตัวละครตัวนั้น',
  'your leader': 'ลีดเดอร์ของเรา',
  'your 1 leader': 'ลีดเดอร์ของเรา',
  'your 1 active leader': 'ลีดเดอร์ของเราที่ตั้งอยู่',
  "your opponent's leader": 'ลีดเดอร์ของคู่แข่ง',
  'all characters': 'ตัวละครทั้งหมดของทั้งสองฝ่าย',
  'all of their characters': 'ตัวละครทั้งหมดของคู่แข่ง',
  'the selected character': 'ตัวละครที่เลือก',
  'the selected card': 'การ์ดที่เลือก',
  'the selected cards': 'การ์ดที่เลือก',
  'the revealed card': 'การ์ดที่เปิด',
  'the character played with this effect': 'ตัวละครที่ลงด้วยเอฟเฟกต์นี้',
  "the opponent's character you battled with": 'ตัวละครคู่แข่งที่แบทเทิลด้วย',
}

const COUNT =
  /^(?:(up to )?(?:a )?(?:total of )?(up to )?(\d+) (?:total )?(?:each )?(?:of (?!your opponent's hand))?|(all) (?:of )?|(any number of )|(?:an? |one of )(?=\S))/i

/** Lists such as "{A}, {B}, or {C} type" and "[A] or [B]". */
const LIST = String.raw`([{["][^\]}"]+[\]}"](?:(?:,? or |, )[{["][^\]}"]+[\]}"])*)`
const listed = (text: string) =>
  [...text.matchAll(/[{["]([^\]}"]+)[\]}"]/g)].map((m) => m[1]).join(' หรือ ')
const TYPE_LIST = new RegExp(`^${LIST} types? `, 'i')
const NAME_LIST = new RegExp(
  `^${LIST}(?: (Leaders?|Characters?|cards?|Character cards?))?$`,
  'i'
)
const ATTRIBUTE_FIRST = new RegExp(`^${ATTRIBUTE} `, 'i')

/** Turns "up to 1 of your opponent's Characters with ..." into Thai. */
function target(phrase: string): string | null {
  // Card names that contain quotes would break the lists below.
  let rest = phrase
    .trim()
    .replace(/\[[^\]]*"[^\]]*\]/g, (name) => name.replace(/"/g, "''"))
  const self = SELF[rest.toLowerCase()]
  if (self) return self

  const eitherSelf = rest.match(
    /^this (Leader|Character) or 1 of your Characters$/i
  )
  if (eitherSelf) {
    const own =
      eitherSelf[1].toLowerCase() === 'leader' ? 'ลีดเดอร์' : 'ตัวละคร'
    return `${own}นี้หรือตัวละครของเรา 1 ใบ`
  }

  // Two targets, each with its own number or owner.
  const pair = rest.match(
    /^(.+?),? (and|or) ((?:up to |to )?(?:an additional )?(?:\d+ |all (?:of )?|this |your ).+)$/i
  )
  if (pair) {
    const first = target(pair[1])
    const second = first && target(pair[3].replace(/^to /i, ''))
    if (second)
      return `${first} ${pair[2].toLowerCase() === 'and' ? 'และ' : 'หรือ'}${second}`
  }

  let count = ''
  rest = rest.replace(COUNT, (_, upTo, alsoUpTo, number, all, any) => {
    if (all) count = 'ทั้งหมด'
    else if (any) count = 'กี่ใบก็ได้'
    else if (number) count = `${upTo || alsoUpTo ? 'สูงสุด ' : ''}${number} ใบ`
    return ''
  })

  let owner = ''
  rest = rest.replace(
    /^(your opponent's|their|your) (other )?/i,
    (_, who: string, other) => {
      owner = `${other ? 'ใบอื่น' : ''}ของ${whose(who)}`
      return ''
    }
  )
  // "with X and a cost of 5" is the same as "with X with a cost of 5".
  rest = rest
    .replace(
      /,? and (?=(?:an? (?:base )?(?:cost|power|type)\b|no base effect|without |\d+ (?:base )?power|different card names|the ["{[(]))/gi,
      ' with '
    )
    .replace(/ with without /gi, ' without ')

  const details: string[] = []
  for (let found = true; found; ) {
    found = false
    for (const [pattern, thai] of SUFFIXES) {
      const match = rest.match(pattern)
      if (match) {
        details.unshift(thai(match))
        rest = rest.slice(0, match.index)
        found = true
      }
    }
  }

  const adjectives: string[] = []
  let alternatives: string[] = []
  for (let found = true; found; ) {
    found = false
    const take = (pattern: RegExp, thai: (m: RegExpMatchArray) => string) => {
      const match = rest.match(pattern)
      if (!match) return
      adjectives.push(thai(match))
      rest = rest.slice(match[0].length)
      found = true
    }
    take(/^(rested|active) /i, (m) =>
      m[1].toLowerCase() === 'rested' ? 'นอนอยู่' : 'ตั้งอยู่'
    )
    take(/^currently given /i, () => 'ที่ติดอยู่แล้ว')
    take(/^face-up /i, () => 'หงายอยู่')
    take(
      /^(red|green|blue|purple|black|yellow) /i,
      (m) => COLORS[m[1].toLowerCase()]
    )
    take(/^(\d+) cost /i, (m) => `คอสต์ ${m[1]}`)
    // "[Dracule Mihawk] or {Thriller Bark Pirates} type" starts with a name.
    const types = rest.match(TYPE_LIST)
    if (types) {
      const all = listed(types[1]).split(' หรือ ')
      const named = all.filter((item) => !isTrait(item))
      if (named.length > 0 && named.length < all.length) {
        alternatives = named
        adjectives.push(
          `ประเภท ${all.filter((item) => isTrait(item)).join(' หรือ ')}`
        )
        rest = rest.slice(types[0].length)
        found = true
      } else take(TYPE_LIST, (m) => `ประเภท ${listed(m[1])}`)
    }
    take(ATTRIBUTE_FIRST, (m) => attribute(m[1]))
    take(/^\[(Blocker)\] (?=Character)/i, () => 'มีบล็อกเกอร์')
  }

  const names = rest.match(NAME_LIST)
  let noun = NOUNS.find(([pattern]) => pattern.test(rest))?.[1]
  if (names)
    noun =
      (/^Leader/i.test(names[2] ?? '') ? 'ลีดเดอร์ ' : '') + listed(names[1])
  if (!noun) {
    const leader = rest.match(/^Leader \[([^\]]+)\]$/)
    if (leader) noun = `ลีดเดอร์ ${leader[1]}`
  }
  if (!noun) {
    // "Event or {Punk Hazard} type cards": two kinds that share the rest.
    for (const separator of [', or ', ' or ', ' and ']) {
      const at = rest.indexOf(separator)
      if (at < 0) continue
      const first = target(rest.slice(0, at))
      const second = first && target(rest.slice(at + separator.length))
      if (second) {
        // A type or colour before the first kind says nothing about the second.
        const own = adjectives.filter((word) => !/อยู่$/.test(word))
        adjectives.splice(
          0,
          adjectives.length,
          ...adjectives.filter((word) => /อยู่$/.test(word))
        )
        noun = `${first}${own.length > 0 ? ` (${own.join(', ')})` : ''}${separator === ' and ' ? ' และ' : ' หรือ '}${second}`
        break
      }
    }
  }
  if (!noun) return null
  if (alternatives.length > 0) {
    noun = `${alternatives.join(' หรือ ')} หรือ${noun} (${adjectives.join(', ')})`
    adjectives.length = 0
  }
  const filters = [...adjectives, ...details].join(', ')
  return [noun + owner, count, filters && `(${filters})`]
    .filter(Boolean)
    .join(' ')
}

/** "K.O.'d in battle by your opponent's effect" without its subject. */
function passive(text: string): string | null {
  const parts = text.split(/ or (?:would be |is )?(?=K\.O\.|rested|removed)/i)
  if (parts.length > 1) {
    const thai = parts.map(passive)
    return thai.every(Boolean) ? thai.join('หรือ') : null
  }
  const match = text.match(
    /^(K\.O\.'d|rested|removed from the field|trashed)( in battle)?(?: by (.+?))?( during this turn)?$/i
  )
  if (!match) return null
  const verb = {
    k: 'ถูก K.O.',
    rem: 'ออกจากสนาม',
    res: 'ถูกจับนอน',
    t: 'ถูกทิ้งลงแทรช',
  }[/^(k|rem|res|t)/i.exec(match[1])![1].toLowerCase()]
  const by = match[3] && agent(match[3])
  if (by === null) return null
  return [verb, match[2] && ' จากการแบทเทิล', by, match[4] && ' ในเทิร์นนี้']
    .filter(Boolean)
    .join('')
}

/** Who or what causes something, after "by". */
function agent(text: string): string | null {
  const effect = text.match(
    /^(?:an? )?(your opponent's |your )?(Leader and Character |Character's )?effects?$/i
  )
  if (effect)
    return ` ด้วยเอฟเฟกต์${effect[2] ? (/^L/i.test(effect[2]) ? 'ลีดเดอร์และตัวละคร' : 'ตัวละคร') : ''}${effect[1] ? `ของ${whose(effect[1].trim())}` : ''}`
  if (/^your opponent$/i.test(text)) return ' โดยคู่แข่ง'
  const of = text.match(/^effects of (.+)$/i)
  const thai = target(of ? of[1] : text)
  return thai && (of ? ` ด้วยเอฟเฟกต์ของ${thai}` : ` โดย${thai}`)
}

/** What must happen first, after "when". */
function event(text: string): string | null {
  const plain = text.replace(/,$/, '')
  const known = PHRASES[plain[0].toLowerCase() + plain.slice(1)]
  if (known) return known
  const happens = text.match(
    /^(.+?) (?:is|are|becomes|has been) ((?:K\.O|rested|removed|trashed).+)$/i
  )
  if (happens) {
    const who = target(happens[1])
    const what = passive(happens[2])
    return who && what && `${who} ${what}`
  }
  const plays = text.match(/^(you|your opponent) (?:plays?) (.+)$/i)
  if (plays) {
    const what = target(plays[2])
    return what && `${/^you$/i.test(plays[1]) ? 'เรา' : 'คู่แข่ง'}ลง${what}`
  }
  const attacks = text.match(/^(.+) attacks( or is attacked)?$/i)
  if (attacks) {
    const who = target(attacks[1])
    return who && `${who} โจมตี${attacks[2] ? 'หรือถูกโจมตี' : ''}`
  }
  return null
}

/** "every 5 cards in your trash", for effects that grow with a number. */
function perEach(text: string): string | null {
  const known = PHRASES[text]
  if (known) return known
  const [, number, what] = text.match(/^(\d+ )?(?:of )?(.+)$/)!
  const thai = target(what)
  return thai && `${thai} ทุก ${number?.trim() ?? 1} ใบ`
}

const KEYWORD_GAIN: Record<string, string> = { Rush: '[Rush]' }

/** "+1000 power and [Blocker]" after "gains". */
function gained(text: string): string | null {
  const choice = /, or | or /.test(text)
  const parts = text
    .replace(/^(?:an additional|and) /i, '')
    .split(/,? (?:and|or) |, /)
    .map((gain) => {
      const number = gain.match(/^([+-])(\d+) (power|cost|Counter)$/i)
      if (number) {
        const what = { p: 'พลัง', c: 'คอสต์' }[number[3][0].toLowerCase()]
        return `${/^counter$/i.test(number[3]) ? 'เคาน์เตอร์' : what} ${number[1]}${number[2]}`
      }
      const keyword = (KEYWORD_GAIN[gain] ?? gain).match(/^\[([^\]]+)\]$/)
      const label = keyword && KEYWORDS[normaliseTag(keyword[1])]
      return label ? `ได้${label.split(':')[0]}` : null
    })
  if (!parts.every(Boolean)) return null
  return choice
    ? `เลือกได้ 1 อย่าง: ${parts.join(' หรือ ')}`
    : parts.join(' และ')
}

type Rule = [RegExp, (m: RegExpMatchArray) => string | null]

/** Builds a rule whose first capture group is a target phrase. */
const onTarget =
  (write: (thaiTarget: string, m: RegExpMatchArray) => string) =>
  (m: RegExpMatchArray) => {
    const thai = target(m[1])
    return thai && write(thai, m)
  }

const RULES: Rule[] = [
  [/^draw (\d+) cards?$/i, (m) => `จั่ว ${m[1]} ใบ`],
  [/^draw up to (\d+) cards?$/i, (m) => `จั่วได้ไม่เกิน ${m[1]} ใบ`],
  [
    /^trash (\d+) cards? from the top of your deck$/i,
    (m) => `ทิ้งการ์ดบนสุดของเด็คลงแทรช ${m[1]} ใบ`,
  ],
  [
    /^place (\d+) cards? from your hand at the (top or )?bottom of your deck(?: in any order)?$/i,
    (m) => `วางการ์ดบนมือ ${m[1]} ใบ${m[2] ? 'บนหรือ' : ''}ใต้เด็ค`,
  ],
  [/^shuffle your deck$/i, () => 'สับเด็ค'],
  [
    /^reveal (\d+) cards? from the top of your deck$/i,
    (m) => `เปิดการ์ดบนสุดของเด็ค ${m[1]} ใบ`,
  ],
  [
    /^(?:you may )?turn (\d+) cards? from the top of your Life cards face-(up|down)$/i,
    (m) =>
      `${m[2].toLowerCase() === 'up' ? 'หงาย' : 'คว่ำ'}ไลฟ์ใบบนสุดของเรา ${m[1]} ใบ`,
  ],
  [/^turn all of your Life cards face-down$/i, () => 'คว่ำไลฟ์ของเราทั้งหมด'],
  [
    /^trash (up to )?(\d+) cards? from the top of your( opponent's)? Life cards$/i,
    (m) =>
      `ทิ้งไลฟ์ใบบนสุดของ${m[3] ? 'คู่แข่ง' : 'เรา'}ลงแทรช ${m[1] ? 'สูงสุด ' : ''}${m[2]} ใบ`,
  ],
  [
    /^add (up to )?(\d+) cards? from the top of your opponent's Life cards to the owner's hand$/i,
    (m) =>
      `ส่งไลฟ์ใบบนสุดของคู่แข่งขึ้นมือเจ้าของ ${m[1] ? 'สูงสุด ' : ''}${m[2]} ใบ`,
  ],
  [
    /^add (.+) to the top of your Life cards( face-up)?$/i,
    (m) => {
      if (/from the top of your deck$/i.test(m[1])) return null
      const thai = target(m[1])
      return thai && `วาง${thai} ไว้บนสุดของไลฟ์เรา${m[2] ? ' แบบหงาย' : ''}`
    },
  ],
  [
    /^look at up to 1 card from the top of your or your opponent's Life cards,? and place it at the top or bottom of the Life cards$/i,
    () => 'ดูไลฟ์ใบบนสุดของเราหรือคู่แข่ง 1 ใบ แล้ววางกลับบนสุดหรือล่างสุด',
  ],
  [
    /^you cannot play Character cards(?: with a base cost of (\d+) or more)?$/i,
    (m) => `เราลงตัวละคร${m[1] ? `คอสต์ตั้งต้น ${m[1]} ขึ้นไป` : ''}ไม่ได้`,
  ],
  [
    /^return (\d+) DON!! cards? from your field to your DON!! deck$/i,
    (m) => `คืน DON!! บนสนาม ${m[1]} ใบกลับเด็ค DON!!`,
  ],
  [
    /^your opponent returns (\d+) DON!! cards? from their field to their DON!! deck$/i,
    (m) => `คู่แข่งคืน DON!! บนสนาม ${m[1]} ใบกลับเด็ค DON!!`,
  ],
  [
    /^under the rules of this game, you may have any number of this card in your deck$/i,
    () => 'ใส่การ์ดใบนี้ในเด็คกี่ใบก็ได้',
  ],
  [
    /^also treat this card's name as \[([^\]]+)\] according to the rules$/i,
    (m) => `ถือว่าการ์ดนี้ชื่อ ${m[1]} ด้วย`,
  ],
  [/^trash the rest$/i, () => 'ที่เหลือลงแทรช'],
  [
    /^your opponent trashes (\d+) cards? from their hand$/i,
    (m) => `คู่แข่งทิ้งการ์ดบนมือ ${m[1]} ใบ`,
  ],
  [/^play this card$/i, () => 'ลงการ์ดใบนี้ได้เลย'],
  [
    /^activate this card's \[([^\]]+)\] effect$/i,
    (m) => {
      const timing = timingLabel(m[1])
      return timing ? `ใช้เอฟเฟกต์ "${timing}" ของการ์ดนี้` : null
    },
  ],
  [
    /^(?:DON!!\s*[-−–]?\s*(\d+))$/i,
    (m) => `คืน DON!! บนสนาม ${m[1]} ใบกลับเด็ค DON!!`,
  ],
  [/^\((\d+)\)$/, (m) => `จับ DON!! ของเรา ${m[1]} ใบ นอน`],
  [
    /^add up to (\d+) DON!! cards? from your DON!! deck and (set (?:it|them) as active|rest (?:it|them))$/i,
    (m) =>
      `เพิ่ม DON!! จากเด็ค DON!! ไม่เกิน ${m[1]} ใบ แบบ${/^set/i.test(m[2]) ? 'ตั้ง' : 'นอน'}`,
  ],
  [
    /^add up to (\d+) DON!! cards? as (active|rested) from your DON!! deck$/i,
    (m) =>
      `เพิ่ม DON!! จากเด็ค DON!! ไม่เกิน ${m[1]} ใบ แบบ${m[2].toLowerCase() === 'active' ? 'ตั้ง' : 'นอน'}`,
  ],
  [
    /^give up to (\d+) rested DON!! cards? to (.+)$/i,
    (m) => {
      const thai = target(m[2])
      return thai && `ติด DON!! ที่นอนอยู่ไม่เกิน ${m[1]} ใบให้${thai}`
    },
  ],
  [
    /^give (.+) up to (\d+) rested DON!! cards?$/i,
    onTarget((t, m) => `ติด DON!! ที่นอนอยู่ไม่เกิน ${m[2]} ใบให้${t}`),
  ],
  [
    /^look at (\d+) cards? from the top of your deck and place them at the top or bottom of the deck in any order$/i,
    (m) => `ดูการ์ดบนเด็ค ${m[1]} ใบ แล้วจัดลำดับวางไว้บนหรือใต้เด็ค`,
  ],
  [
    /^look at (\d+) cards? from the top of your deck$/i,
    (m) => `ดูการ์ดบนเด็ค ${m[1]} ใบ`,
  ],
  [
    /^reveal (.+) and add (?:it|them) to your hand$/i,
    onTarget((t) => `เปิด${t} แล้วเอาขึ้นมือ`),
  ],
  [
    /^place the rest at the (top or )?bottom of (?:your|the) deck( in any order)?$/i,
    (m) =>
      `ที่เหลือวาง${m[1] ? 'บนหรือ' : ''}ใต้เด็ค${m[2] ? ' เรียงเองได้' : ''}`,
  ],
  [
    /^add up to (\d+) cards? from the top of your deck to the top of your Life cards$/i,
    (m) => `เพิ่มการ์ดบนเด็คไปไว้บนสุดของไลฟ์ ไม่เกิน ${m[1]} ใบ`,
  ],
  [
    /^add (\d+) cards? from the top( or bottom)? of your Life cards to your hand$/i,
    (m) => `เอาไลฟ์ใบบนสุด${m[2] ? 'หรือล่างสุด' : ''} ${m[1]} ใบขึ้นมือ`,
  ],
  [/^add (.+) to your hand$/i, onTarget((t) => `เอา${t} ขึ้นมือ`)],
  [
    /^your opponent cannot activate \[Blocker\]$/i,
    () => 'คู่แข่งใช้บล็อกเกอร์ไม่ได้',
  ],
  [/^K\.O\. (.+)$/i, onTarget((t) => `K.O. ${t}`)],
  [/^rest (.+)$/i, onTarget((t) => `จับ${t} นอน`)],
  [/^set (.+) as active$/i, onTarget((t) => `ตั้ง${t} ขึ้น`)],
  [
    /^return (.+) to the owner's hand$/i,
    onTarget((t) => `เด้ง${t} กลับมือเจ้าของ`),
  ],
  [/^return (.+) to your hand$/i, onTarget((t) => `เด้ง${t} กลับมือเรา`)],
  [
    /^place (.+) at the bottom of the owner's deck$/i,
    onTarget((t) => `ส่ง${t} ไปใต้เด็คเจ้าของ`),
  ],
  [/^play (.+) rested$/i, onTarget((t) => `ลง${t} แบบนอน`)],
  [/^play (.+)$/i, onTarget((t) => `ลง${t}`)],
  [/^trash (.+)$/i, onTarget((t) => `ทิ้ง${t} ลงแทรช`)],
  [
    /^give (.+) [-−–]?(\d+) power$/i,
    onTarget((t, m) => `ลดพลัง${t} ลง ${m[2]}`),
  ],
  [
    /^give (.+) [-−–]?(\d+) cost$/i,
    onTarget((t, m) => `ลดคอสต์${t} ลง ${m[2]}`),
  ],
  [
    /^(.+?) (?:gains?|have an?|has an?) (.+)$/i,
    (m) => {
      const thai = target(m[1])
      const gains = thai && gained(m[2])
      return gains && `${thai} ${gains}`
    },
  ],
  [
    /^(.+?)'s? base power becomes? (\d+)$/i,
    onTarget((t, m) => `พลังตั้งต้นของ${t} เป็น ${m[2]}`),
  ],
  [/^(.+) cannot attack$/i, onTarget((t) => `${t} โจมตีไม่ได้`)],
  [/^(.+) cannot be rested$/i, onTarget((t) => `${t} ถูกจับนอนไม่ได้`)],
  [
    /^(.+) cannot activate \[Blocker\]$/i,
    onTarget((t) => `${t} ใช้บล็อกเกอร์ไม่ได้`),
  ],
  [
    /^(.+) will not become active in your opponent's next Refresh Phase$/i,
    onTarget((t) => `${t} จะไม่ตั้งขึ้นในรีเฟรชเฟสหน้าของคู่แข่ง`),
  ],
  [
    /^(.+) can also attack (?:your opponent's )?active Characters$/i,
    onTarget((t) => `${t} โจมตีตัวละครที่ตั้งอยู่ได้ด้วย`),
  ],
  [
    /^negate the effect of (.+)$/i,
    onTarget((t) => `เอฟเฟกต์ของ${t} ใช้ไม่ได้`),
  ],
  [
    /^(.+?) cannot be (.+)$/i,
    (m) => {
      const thai = target(m[1])
      const what = thai && passive(m[2])
      return what && `${thai} ไม่${what}`
    },
  ],
  [
    /^none of (your .+?) can be (.+)$/i,
    (m) => clause(`all of ${m[1]} cannot be ${m[2]}`),
  ],
  [
    /^(.+?) (?:(?:can|cannot) )?((?:cannot be|gains?|base power becomes) .+?) and (?:it )?((?:cannot be|gains?) .+)$/i,
    (m) => {
      const thai = target(m[1])
      const first = thai && clause(`${m[1]} ${m[2]}`)
      const second = first && clause(`${m[1]} ${m[3]}`)
      return second && `${first} และ${second.slice(thai.length).trim()}`
    },
  ],
  [
    /^the base power of (.+) becomes (\d+)$/i,
    onTarget((t, m) => `พลังตั้งต้นของ${t} เป็น ${m[2]}`),
  ],
  [
    /^(.+) can attack Characters on the turn in which (?:it is|they are) played$/i,
    onTarget((t) => `${t} โจมตีตัวละครได้ตั้งแต่เทิร์นที่ลง`),
  ],
  [
    /^(.+) will not become active in (your|your opponent's|the) next Refresh Phase$/i,
    onTarget(
      (t, m) =>
        `${t} จะไม่ตั้งขึ้นในรีเฟรชเฟสหน้า${/^the$/i.test(m[2]) ? '' : `ของ${whose(m[2])}`}`
    ),
  ],
  [
    /^(your opponent's|your) \[On Play\] effects are negated$/i,
    (m) => `เอฟเฟกต์ "เมื่อลงสนาม" ของ${whose(m[1])}ใช้ไม่ได้`,
  ],
  [/^(.+)'s effect is negated$/i, onTarget((t) => `เอฟเฟกต์ของ${t} ใช้ไม่ได้`)],
  [
    /^negate the effects of (.+)$/i,
    onTarget((t) => `เอฟเฟกต์ของ${t} ใช้ไม่ได้`),
  ],
  [
    /^give (.+) \+(\d+) (power|cost)$/i,
    onTarget((t, m) => `${t} ${/p/i.test(m[3]) ? 'พลัง' : 'คอสต์'} +${m[2]}`),
  ],
  [
    /^give [-−–]?(\d+) power during this turn to (.+)$/i,
    (m) => {
      const thai = target(m[2])
      return thai && `ลดพลัง${thai} ลง ${m[1]} ในเทิร์นนี้`
    },
  ],
  [
    /^give (.+?) (up to )?(\d+) rested DON!! cards?( each)?$/i,
    onTarget(
      (t, m) =>
        `ติด DON!! ที่นอนอยู่${m[2] ? 'ไม่เกิน' : ''} ${m[3]} ใบให้${t}${m[4] ? ' ใบละเท่ากัน' : ''}`
    ),
  ],
  [
    /^give ((?:up to )?(?:\d+ )(?:total )?(?:of )?(?:your |your opponent's )?(?:active |rested |currently given )?DON!! cards?)(?: from your opponent's cost area)? to (.+)$/i,
    (m) => {
      const don = target(m[1])
      const thai = don && target(m[2])
      return thai && `เอา ${don} ไปติดให้${thai}`
    },
  ],
  [/^(?:reveal|show) (.+)$/i, onTarget((t) => `เปิด${t}ให้ดู`)],
  [/^select (.+)$/i, onTarget((t) => `เลือก${t}`)],
  [/^K\.O\. or rest (.+)$/i, onTarget((t) => `เลือก K.O. หรือจับนอน: ${t}`)],
  [
    /^add (.+) to the (top or bottom|top) of (?:the owner's|your opponent's|your|their) Life cards(?: (face-up|face-down))?$/i,
    onTarget(
      (t, m) =>
        `วาง${t} ไว้บนสุด${/bottom/i.test(m[2]) ? 'หรือล่างสุด' : ''}ของไลฟ์เจ้าของ${m[3] ? (/up/i.test(m[3]) ? ' แบบหงาย' : ' แบบคว่ำ') : ''}`
    ),
  ],
  [
    /^place (.+) at the top or bottom of (?:the owner's|your opponent's|their) Life cards face-up$/i,
    onTarget((t) => `วาง${t} ไว้บนสุดหรือล่างสุดของไลฟ์เจ้าของ แบบหงาย`),
  ],
  [
    /^(?:place|return) (.+) (?:at|to) (?:the )?(top or bottom|top|bottom) of (the owner's|your|their|the) deck( in any order)?(?: of the owner's choosing)?$/i,
    onTarget(
      (t, m) =>
        `วาง${t} ${/top or/i.test(m[2]) ? 'บนหรือใต้' : /top/i.test(m[2]) ? 'บน' : 'ใต้'}เด็ค${/^the$/i.test(m[3]) ? '' : whose(m[3])}${m[4] ? ' เรียงเองได้' : ''}`
    ),
  ],
  [
    /^return (.+) to (your|their) DON!! deck$/i,
    onTarget((t, m) => `คืน ${t} กลับเด็ค DON!! ของ${whose(m[2])}`),
  ],
  [
    /^your opponent (places|returns|trashes|rests) (.+)$/i,
    (m) => {
      const verb = { p: 'place', re: 'return', t: 'trash', r: 'rest' }[
        /^(p|ret|t|r)/i.exec(m[1])![1].toLowerCase().replace('ret', 're')
      ]
      const thai = clause(`${verb} ${m[2]}`)
      return thai && `คู่แข่งต้อง${thai}`
    },
  ],
  [
    /^draw cards? so that you have (\d+) cards in your hand$/i,
    (m) => `จั่วจนมีการ์ดบนมือ ${m[1]} ใบ`,
  ],
  [/^draw a card$/i, () => 'จั่ว 1 ใบ'],
  [
    /^deal (\d+) damage to your opponent$/i,
    (m) => `ทำ ${m[1]} ดาเมจใส่คู่แข่ง`,
  ],
  [
    /^look at (?:up to )?(\d+) cards? from the top of (your|your opponent's) deck$/i,
    (m) => `ดูการ์ดบนเด็ค${whose(m[2])} ${m[1]} ใบ`,
  ],
  [
    /^(?:place|return|reorganize) (?:it|them) (?:at|to|as) the top or bottom of (?:your|the) deck(?: in any order)?$/i,
    () => 'จัดลำดับวางไว้บนหรือใต้เด็ค',
  ],
  [
    /^(add|turn|trash) (\d+) cards? from the top or bottom of your Life cards( face-(?:up|down))?$/i,
    (m) =>
      /^turn/i.test(m[1])
        ? m[3]
          ? `${/up/i.test(m[3]) ? 'หงาย' : 'คว่ำ'}ไลฟ์ใบบนสุดหรือล่างสุดของเรา ${m[2]} ใบ`
          : null
        : /^trash/i.test(m[1])
          ? `ทิ้งไลฟ์ใบบนสุดหรือล่างสุดของเราลงแทรช ${m[2]} ใบ`
          : null,
  ],
  [
    /^reveal (.+), add (?:it|them) to your hand$/i,
    onTarget((t) => `เปิด${t} แล้วเอาขึ้นมือ`),
  ],
  [
    /^all of your \[([^\]]+)\] cards' base power and this Character's base power become (\d+)$/i,
    (m) => `พลังตั้งต้นของ ${m[1]} ทั้งหมดของเราและตัวละครนี้เป็น ${m[2]}`,
  ],
  [
    /^your opponent cannot attack any card other than the Character \[([^\]]+)\]$/i,
    (m) => `คู่แข่งโจมตีได้เฉพาะตัวละคร ${m[1]} เท่านั้น`,
  ],
  [
    /^look at (\d+) cards from the top of your deck, reorganize them in any order and place them at the top or bottom of your deck$/i,
    (m) => `ดูการ์ดบนเด็ค ${m[1]} ใบ แล้วจัดลำดับวางไว้บนหรือใต้เด็ค`,
  ],
  [
    /^your opponent cannot activate the \[Blocker\] of any (.+)$/i,
    onTarget((t) => `คู่แข่งใช้บล็อกเกอร์ของ${t} ไม่ได้`),
  ],
  [/^choose (.+)$/i, onTarget((t) => `เลือก${t}`)],
  [/^activate (.+)$/i, onTarget((t) => `ใช้${t}`)],
]

const CONDITIONS: Rule[] = [
  [
    /^(you|your opponent) (?:have|has) (\d+) or (less|more) (Life cards|cards in (?:your|their) (?:hand|trash)|DON!! cards on (?:your|their) field|rested cards)$/i,
    (m) => {
      const who = m[1].toLowerCase() === 'you' ? 'เรา' : 'คู่แข่ง'
      const what = /life/i.test(m[4])
        ? 'ไลฟ์'
        : /hand/i.test(m[4])
          ? 'การ์ดบนมือ'
          : /trash/i.test(m[4])
            ? 'การ์ดในแทรช'
            : /DON/i.test(m[4])
              ? 'DON!! บนสนาม'
              : 'การ์ดที่นอนอยู่'
      return `${who}มี${what} ${m[2]} ใบ${m[3].toLowerCase() === 'less' ? 'หรือน้อยกว่า' : 'ขึ้นไป'}`
    },
  ],
  [
    /^your Leader (?:has|is) the [{["]([^\]}"]+)[\]}"] type$/i,
    (m) => `ลีดเดอร์เราเป็นประเภท ${m[1]}`,
  ],
  [
    /^your Leader's type includes "([^"]+)"$/i,
    (m) => `ลีดเดอร์เรามีประเภท ${m[1]}`,
  ],
  [/^your Leader is \[([^\]]+)\]$/i, (m) => `ลีดเดอร์เราคือ ${m[1]}`],
  [/^your Leader is multicolored$/i, () => 'ลีดเดอร์เรามีหลายสี'],
  [/^you do$/i, () => 'ทำตามนั้น'],
  [
    /^you have (?:a |an )?((?!\d|no )(?:.*Character.*|\[[^\]]+\]))$/i,
    onTarget((t) => `เรามี${t} บนสนาม`),
  ],
  [
    /^you don't have (?:a |an )?(\[[^\]]+\])$/i,
    onTarget((t) => `เราไม่มี${t} บนสนาม`),
  ],
  [
    /^you have (\d+) or more ((?:rested )?Characters.*)$/i,
    (m) => {
      const thai = target(m[2])
      return thai && `เรามี${thai} บนสนาม ${m[1]} ใบขึ้นไป`
    },
  ],
  [
    /^your opponent has a (Character.*)$/i,
    onTarget((t) => `คู่แข่งมี${t} บนสนาม`),
  ],
  [
    /^you and your opponent have a total of (\d+) or (less|more) Life cards$/i,
    (m) =>
      `ไลฟ์สองฝ่ายรวมกัน ${m[1]} ใบ${m[2].toLowerCase() === 'less' ? 'หรือน้อยกว่า' : 'ขึ้นไป'}`,
  ],
  [
    /^the number of DON!! cards on your field is equal to or less than the number on your opponent's field$/i,
    () => 'DON!! บนสนามเราไม่มากกว่าของคู่แข่ง',
  ],
  [
    /^there is a Character with a cost of (\d+) or more$/i,
    (m) => `มีตัวละครคอสต์ตั้งแต่ ${m[1]} ขึ้นไปบนสนาม`,
  ],
  [
    /^(you|your opponent) (?:have|has) (\d+) (?:or (less|more) )?(.+)$/i,
    (m) => {
      const thai = target(m[4])
      const who = /^you$/i.test(m[1]) ? 'เรา' : 'คู่แข่ง'
      const limit = !m[3] ? '' : /less/i.test(m[3]) ? 'หรือน้อยกว่า' : 'ขึ้นไป'
      return thai && `${who}มี${thai} ${m[2]} ใบ${limit}`
    },
  ],
  [
    /^(you|your opponent) (?:have|has) no (other )?(.+)$/i,
    (m) => {
      const thai = target(m[3])
      return (
        thai &&
        `${/^you$/i.test(m[1]) ? 'เรา' : 'คู่แข่ง'}ไม่มี${thai}${m[2] ? ' ใบอื่น' : ''}`
      )
    },
  ],
  [
    /^you only have (Characters.*|.+ type Characters)$/i,
    onTarget((t) => `ตัวละครบนสนามเรามีแต่${t}`),
  ],
  [
    /^the only Characters on your field are (.+)$/i,
    onTarget((t) => `ตัวละครบนสนามเรามีแต่${t}`),
  ],
  [
    /^(you|your opponent) (?:have|has) ((?:an? )?(?:rested |face-up )?(?:Stage|Leader|Life|Character|[{["]).*)$/i,
    (m) => {
      const thai = target(m[2])
      return thai && `${/^you$/i.test(m[1]) ? 'เรา' : 'คู่แข่ง'}มี${thai}`
    },
  ],
  [
    /^(there is|your opponent has) a Character with a cost of 0 or with a cost of 8 or more$/i,
    (m) =>
      `${/^t/i.test(m[1]) ? 'มีตัวละคร' : 'คู่แข่งมีตัวละคร'}คอสต์ 0 หรือคอสต์ตั้งแต่ 8 ขึ้นไปบนสนาม`,
  ],
  [
    /^you have a total of (\d+) or more given DON!! cards$/i,
    (m) => `เรามี DON!! ที่ติดอยู่รวม ${m[1]} ใบขึ้นไป`,
  ],
  [/^there is an? (.+)$/i, onTarget((t) => `มี${t} บนสนาม`)],
  [
    /^there are (\d+) or more (Characters.+)$/i,
    (m) => {
      const thai = target(m[2])
      return thai && `มี${thai} บนสนาม ${m[1]} ใบขึ้นไป`
    },
  ],
  [
    /^(your Leader|your opponent's Leader|this Character|that Character|it|the revealed card|the trashed card) has (?:a cost of )?(\d+) (?:power )?or (less|more)(?: power)?$/i,
    (m) => {
      const cost = /a cost of/i.test(m[0])
      return `${target(m[1]) ?? 'การ์ดที่ทิ้ง'} ${cost ? 'คอสต์' : 'พลัง'} ${atMost(m[2], m[3])}`
    },
  ],
  [
    /^(this Character|your Leader|this Leader) is (active|rested)$/i,
    onTarget((t, m) => `${t} ${/^a/i.test(m[2]) ? 'ตั้งอยู่' : 'นอนอยู่'}`),
  ],
  [
    /^(.+?) (?:was|has) played on this turn$/i,
    onTarget((t) => `${t} เพิ่งลงในเทิร์นนี้`),
  ],
  [
    /^(?:that card|the revealed card) is (?:an? )?(.+)$/i,
    onTarget((t) => `การ์ดใบนั้นคือ${t}`),
  ],
  [
    /^(?:that|the revealed) card's type includes "([^"]+)"$/i,
    (m) => `การ์ดใบนั้นมีประเภท ${m[1]}`,
  ],
  [
    /^(your Leader|your opponent's Leader|that Character) has the ([^ ]+ )?attribute$/i,
    onTarget(
      (t, m) => `${t} มี${attribute(m[2]?.replace(/[("{[)}\]]/g, '').trim())}`
    ),
  ],
  [
    new RegExp(`^your Leader has the ${LIST} type$`, 'i'),
    (m) => `ลีดเดอร์เราเป็นประเภท ${listed(m[1])}`,
  ],
  [
    /^your Leader is ((?:\[[^\]]+\]|"[^"]+")(?: or \[[^\]]+\])?)$/i,
    (m) => `ลีดเดอร์เราคือ ${listed(m[1])}`,
  ],
]

function applyRules(rules: Rule[], text: string): string | null {
  const known = PHRASES[text[0].toLowerCase() + text.slice(1)] ?? PHRASES[text]
  if (known) return known
  for (const [pattern, write] of rules) {
    const match = text.match(pattern)
    const thai = match && write(match)
    if (thai) return thai
  }
  return null
}

/** Every part of a condition joined by "and" must be understood. */
function condition(text: string): string | null {
  const whole = applyRules(CONDITIONS, text)
  if (whole) return whole
  const at = text.indexOf(' and ')
  if (at < 0) return null
  const first = applyRules(CONDITIONS, text.slice(0, at))
  const second = first && condition(text.slice(at + 5))
  return second && `${first} และ${second}`
}

/** "DON!! 1, You may trash 1 card from your hand" is two payments. */
function payment(text: string): string | null {
  const parts = text
    .split(/, (?=You may )|(?<=\(\d+\)|DON!! [-−–]?\d+)\s*(?=You may )/i)
    .map((part) => clause(part.replace(/^You may /i, '')))
  return parts.every(Boolean) ? parts.join(' และ') : null
}

function clause(text: string): string | null {
  const source = text.trim()
  for (const [pattern, thai] of DURATIONS) {
    if (pattern.test(source)) {
      const body = clause(source.replace(pattern, ''))
      return body && `${body} ${thai}`
    }
  }
  const whole = applyRules(RULES, source)
  if (whole) return whole

  const each = source.match(
    /^(.+?)( during this (?:turn|battle))? (?:for (?:every|each)|per) (.+)$/i
  )
  if (each) {
    const body = clause(each[1] + (each[2] ?? ''))
    const unit = body && perEach(each[3])
    if (unit) return `${body} ต่อ${unit}`
  }

  for (const separator of ['; ', ', then ', ', and ', ' and ']) {
    // Try each place, because a target phrase may contain "and" itself.
    for (
      let at = source.indexOf(separator);
      at > 0;
      at = source.indexOf(separator, at + 1)
    ) {
      const first = clause(source.slice(0, at))
      const rest = source.slice(at + separator.length)
      const optional = rest.replace(/^you may /i, '')
      const next = first && clause(optional)
      const second = next && (optional === rest ? next : `เลือก${next}ได้`)
      if (second) return `${first} แล้ว${second}`
    }
  }
  return null
}

function sentence(text: string): string | null {
  let rest = text.trim()
  const known = PHRASES[rest]
  if (known) return known
  let prefix = ''

  if (/^Then, /i.test(rest)) {
    prefix = 'จากนั้น'
    rest = rest.slice(6)
  }

  if (/^choose one:?$/i.test(rest)) return `${prefix}เลือก 1 ข้อ`

  const heading = rest.match(/^(You may )?(.+):$/i)
  if (heading) {
    const known = clause(heading[2])
    if (known && /^(?:apply|choose|your opponent chooses)/i.test(heading[2]))
      return `${prefix}${known}`
    const pay = known ?? payment(heading[2])
    if (pay) return `${prefix}${heading[1] ? 'เลือกจ่ายได้' : 'จ่าย'}: ${pay}`
  }

  const cost = rest.match(/^(You may )?([^:]+):\s*(.+)$/i)
  if (cost && !/^choose/i.test(cost[2])) {
    const pay = payment(cost[2])
    const result = sentence(cost[3])
    if (pay && result)
      return `${prefix}${cost[1] ? 'เลือกจ่ายได้' : 'จ่าย'}: ${pay} → ${result}`
  }

  const instead = rest.match(
    /^If (.+? and )?(.+?) (?:that )?would (?:be (.+?)|(leave the field)), (you may |you can )?(.+?) instead(?: of that Character being K\.O\.'d)?$/i
  )
  if (instead) {
    const when = instead[1] && condition(instead[1].slice(0, -5))
    const who = target(
      instead[2]
        .replace(/^(?:one|any) of your (.*?)Characters\b/i, 'your $1Character')
        .replace(/^you have an? /i, 'your ')
        .replace(/ Character (\[[^\]]+\])$/, ' $1')
    )
    const event = instead[4] ? 'ออกจากสนาม' : passive(instead[3])
    const result = clause(instead[6])
    if (who && event && result && when !== null)
      return `${prefix}ถ้า${when ? `${when} และ` : ''}${who} จะ${event} ${instead[5] ? `เลือก${result} แทนได้` : `ให้${result} แทน`}`
  }

  const activated = rest.match(/^This effect can be activated when (.+)$/i)
  if (activated) {
    const when = event(activated[1])
    return when && `${prefix}ใช้เอฟเฟกต์นี้ได้เมื่อ${when}`
  }

  // "If A, B" and "When A, B". A list in A may hold commas of its own.
  const opening = rest.match(/^(If|When) /i)?.[1]
  if (opening) {
    const isIf = /^if$/i.test(opening)
    const read = isIf ? condition : event
    for (let at = rest.indexOf(', '); at > 0; at = rest.indexOf(', ', at + 1)) {
      const when = read(rest.slice(opening.length + 1, at))
      const result = when && sentence(rest.slice(at + 2))
      if (result) return `${prefix}${isIf ? 'ถ้า' : 'เมื่อ'}${when} → ${result}`
    }
    const alone = !isIf && /,$/.test(rest) && event(rest.slice(5, -1))
    if (alone) return `${prefix}เมื่อ${alone}:`
  }
  const late = rest.match(/^(.+) if (.+)$/i)
  if (late) {
    const when = condition(late[2])
    const result = when && sentence(late[1])
    if (result) return `${prefix}ถ้า${when} → ${result}`
  }

  const optional = rest.match(/^You may (.+)$/i)
  if (optional) {
    const result = clause(optional[1])
    if (result) return `${prefix}เลือก${result}ได้`
  }

  const result = clause(rest)
  return result && prefix + result
}

/** Puts a space between Thai and Latin words, and removes double spaces. */
const tidy = (text: string) =>
  text
    .replace(/([\u0E00-\u0E7F])(?=[A-Z])/g, '$1 ')
    .replace(/([A-Za-z!)])(?=[\u0E00-\u0E7F])/g, '$1 ')
    .replace(/ {2,}/g, ' ')
    .trim()

/** Remarks about the printing, which say nothing about the effect. */
const PRINT_NOTE =
  /^(?:This card (?:was reprinted|is a reprint)|The main difference between this card)/i

/** Mistakes in the source text that would hide the meaning. */
const FIXES: [RegExp, string][] = [
  [/\s*Disclaimer[\s\S]*$/i, ''],
  [/\(This card can attack[^()]*$/gm, ''],
  [/\band rest it, look at\b/g, 'and rest it. Then, look at'],
  [/\[When Attacking \(1\):/g, '[When Attacking] (1):'],
  [/\[This Character gains/g, 'This Character gains'],
  [/\bblue \[Usopp from/g, 'blue [Usopp] from'],
  [/\bDON!! 2 You may/g, 'DON!! 2, You may'],
  [/\bYou can trash (?=[^.:]*:)/g, 'You may trash '],
  [/\bhand\.:/g, 'hand:'],
  [/\bcan discard\b/g, 'can trash'],
  [/\b(8000) base If your Straw Hat Crew power/g, '$1 base power'],
  [/(\[Rush\])(?=\[Once Per Turn\])/g, '$1.'],
  [/\bAd up to/g, 'Add up to'],
  [/ type, and this Character was/g, ' type and this Character was'],
  [/("|\bmore) give this\b/g, '$1, give this'],
  [/K\.O\.'d add\b/g, "K.O.'d, add"],
  [/\bcost of 2 or less and, if/g, 'cost of 2 or less. If'],
  [/\+12 cost, and if/g, '+12 cost. If'],
  [/ in any order and if/g, ' in any order. If'],
  [/\bK\.?O\.?'d/g, "K.O.'d"],
  [/\bK\.O (?=up to)/g, 'K.O. '],
  [/\bRush: Character\b/g, 'Rush Character'],
  [/\bPiratess\b/g, 'Pirates'],
  [/\bCharactes\b/g, 'Characters'],
  [/\btour opponent/g, 'your opponent'],
  [/\b1o of/g, '1 of'],
  [/\bposer\b/g, 'power'],
  [/\bSAtage\b/g, 'Stage'],
  [/\bPlay-up/g, 'Play up'],
  [/\b1-rested/g, '1 rested'],
  [/\bcost or (\d)/g, 'cost of $1'],
  [/\bcost (\d+) or less/g, 'cost of $1 or less'],
  [/\bwith cost of/g, 'with a cost of'],
  [/\b1ith\b/g, 'with'],
  [/\byour rom your\b/g, 'your'],
  [/\byour, DON/g, 'your DON'],
  [/\bplace the rest a the\b/g, 'place the rest at the'],
  [/\btrash at bottom of\b/g, 'trash at the bottom of'],
  [/\b(this Character)-gains/gi, '$1 gains'],
  [/\bthis Characters gains/gi, 'this Character gains'],
  [/\byours or your opponent's/g, "your or your opponent's"],
  [/\btype include\b/g, 'type includes'],
  [/([a-z])-(\d+ power)/g, '$1 -$2'],
]

function splitSentences(body: string): string[] {
  return body
    .split(
      /(?<!K\.O|\bDr|\bSt|\bMs|\[[^\]]*)\.(?=[\s.]|$|(?:Then|If|This|When|Your?|Up)\b|\[Once)|\n|•/
    )
    .map((part) => part.replace(/(?<!K\.O)\.+\s*$|,? and,?\s*$/i, '').trim())
    .filter((part) => part && !PRINT_NOTE.test(part))
}

/** Whether the card itself has a Trigger, not only mentions the word. */
export const hasTrigger = (effect: string): boolean =>
  explainEffect(effect).some((block) => block.tags.includes(TIMINGS.trigger))

/** Reminder text such as "(This card can attack ...)", but not "(Bentham)". */
const REMINDER = /\s*\([A-Z][^()]*\s[^()]*\)/g

export function explainEffect(effect: string): EffectBlock[] {
  let text = effect
    .replace(/[’]/g, "'")
    .replace(/[“”]/g, '"')
    // A DON!! cost printed as "1 (You may rest the specified number ...)".
    .replace(/(^|[\]\s])(\d+) (?=\(You may rest the specified)/g, '$1($2) ')
    .replace(REMINDER, '')
  for (const [mistake, fix] of FIXES) text = text.replace(mistake, fix)
  const blocks: EffectBlock[] = []
  let tags: string[] = []
  let body = ''

  const flush = () => {
    if (body.trim()) {
      blocks.push({
        tags,
        lines: splitSentences(body).map((part) => {
          const thai = sentence(part)
          return { text: thai ? tidy(thai) : part, translated: thai !== null }
        }),
      })
      tags = []
    }
    body = ''
  }

  // A tag opens a new block only at the start of a sentence. Elsewhere, as in
  // "gains [Rush]", it is part of the sentence.
  const parts = text.split(/(\[[^\]]+\])/)
  for (const part of parts) {
    const tag = part.match(/^\[([^\]]+)\]$/)?.[1]
    const opensBlock = /(^|[.\n•])\s*$/.test(body)
    if (tag && opensBlock) {
      const timing = timingLabel(tag)
      const keyword = KEYWORDS[normaliseTag(tag)]
      if (timing || keyword) flush()
      if (timing) {
        tags.push(timing)
        continue
      }
      if (keyword) {
        const [name, meaning] = keyword.split(': ')
        blocks.push({
          tags: [...tags, name],
          lines: [{ text: meaning, translated: true }],
        })
        tags = []
        continue
      }
    }
    // Two activations such as "[On Play]/[When Attacking]" share one block.
    if (part.trim() === '/' && tags.length > 0 && !body.trim()) continue
    body += part
  }
  flush()
  return blocks
}
