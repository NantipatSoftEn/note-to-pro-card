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
  "on your opponent's attack": 'เมื่อคู่แข่งโจมตี',
}

const KEYWORDS: Record<string, string> = {
  blocker: 'บล็อกเกอร์: นอนการ์ดนี้เพื่อรับการโจมตีแทนได้',
  rush: 'รัช: โจมตีได้ทันทีในเทิร์นที่ลง',
  'rush: character': 'รัช (ตัวละคร): เทิร์นที่ลงโจมตีตัวละครได้ทันที',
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

const DURATIONS: [RegExp, string][] = [
  [/ at the end of this turn$/i, 'ตอนจบเทิร์นนี้'],
  [/ during this turn$/i, 'ในเทิร์นนี้'],
  [/ during this battle$/i, 'ในแบทเทิลนี้'],
  [/ until the start of your next turn$/i, 'จนถึงต้นเทิร์นหน้าของเรา'],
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

const SUFFIXES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [
    / with a (base )?cost of (\d+)(?: or (less|more))?$/i,
    (m) => `คอสต์${m[1] ? 'ตั้งต้น' : ''} ${atMost(m[2], m[3])}`,
  ],
  [
    / with (?:a )?(\d+) (base )?power(?: or (less|more))?$/i,
    (m) => `พลัง${m[2] ? 'ตั้งต้น' : ''} ${atMost(m[1], m[3])}`,
  ],
  [
    / with a cost equal to or less than the number of (your|your opponent's) Life cards$/i,
    (m) =>
      `คอสต์ไม่เกินจำนวนไลฟ์${m[1].toLowerCase() === 'your' ? 'เรา' : 'คู่แข่ง'}`,
  ],
  [
    / with a cost equal to or less than the total of your and your opponent's Life cards$/i,
    () => 'คอสต์ไม่เกินไลฟ์ของสองฝ่ายรวมกัน',
  ],
  [
    / with a type including [{"]([^}"]+)[}"]$/i,
    (m) => `ประเภทที่มีคำว่า ${m[1]}`,
  ],
  [/(?: with| and) a \[Trigger\]$/i, () => 'มีทริกเกอร์'],
  [/ other than \[([^\]]+)\]$/i, (m) => `ยกเว้น ${m[1]}`],
  [/ other than this Character$/i, () => 'ยกเว้นตัวนี้'],
  [/ from your hand or trash$/i, () => 'จากมือหรือแทรชเรา'],
  [/ from your hand$/i, () => 'จากมือเรา'],
  [/ from your trash$/i, () => 'จากแทรชเรา'],
  [/ (?:on|from) your field$/i, () => 'บนสนามเรา'],
]

const NOUNS: [RegExp, string][] = [
  [/^Leader or Character(?: cards?|s)?$/i, 'ลีดเดอร์หรือตัวละคร'],
  [/^Leader or 1 of your Characters$/i, 'ลีดเดอร์หรือตัวละคร 1 ใบ'],
  [/^Leader or Stage cards?$/i, 'ลีดเดอร์หรือสเตจ'],
  [/^Character or Stage(?: cards?)?$/i, 'ตัวละครหรือสเตจ'],
  [/^Life cards?$/i, 'ไลฟ์'],
  [/^Leader(?: cards?)?$/i, 'ลีดเดอร์'],
  [/^Characters?(?: cards?)?$/i, 'ตัวละคร'],
  [/^Events?(?: cards?)?$/i, 'อีเวนต์'],
  [/^Stages?(?: cards?)?$/i, 'สเตจ'],
  [/^DON!! cards?$/i, 'DON!!'],
  [/^cards?$/i, 'การ์ด'],
]

const SELF: Record<string, string> = {
  'this character': 'ตัวละครนี้',
  'this leader': 'ลีดเดอร์นี้',
  'this stage': 'สเตจนี้',
  'this card': 'การ์ดนี้',
  'that card': 'การ์ดใบนั้น',
  'that character': 'ตัวละครตัวนั้น',
  'your leader': 'ลีดเดอร์ของเรา',
}

/** Turns "up to 1 of your opponent's Characters with ..." into Thai. */
function target(phrase: string): string | null {
  let rest = phrase.trim()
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

  let count = ''
  rest = rest.replace(
    /^(?:(up to )?(?:a total of )?(\d+) (?:of )?|(all) (?:of )?)/i,
    (_, upTo, number, all) => {
      count = all ? 'ทั้งหมด' : `${upTo ? 'สูงสุด ' : ''}${number} ใบ`
      return ''
    }
  )

  let owner = ''
  rest = rest.replace(/^(your opponent's|your) /i, (_, who: string) => {
    owner = who.toLowerCase() === 'your' ? 'ของเรา' : 'ของคู่แข่ง'
    return ''
  })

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
  rest = rest.replace(
    /^[{"]([^}"]+)[}"] or [{"]([^}"]+)[}"] type /i,
    (_, first, second) => {
      adjectives.push(`ประเภท ${first} หรือ ${second}`)
      return ''
    }
  )
  for (let found = true; found; ) {
    found = false
    rest = rest.replace(
      /^(?:(rested|active) |(red|green|blue|purple|black|yellow) |[{["]([^\]}"]+)[\]}"] type |\[(Blocker)\] )/i,
      (_, state, color, trait, blocker) => {
        found = true
        if (state)
          adjectives.push(
            state.toLowerCase() === 'rested' ? 'นอนอยู่' : 'ตั้งอยู่'
          )
        if (color) adjectives.push(COLORS[color.toLowerCase()])
        if (trait) adjectives.push(`ประเภท ${trait}`)
        if (blocker) adjectives.push('มีบล็อกเกอร์')
        return ''
      }
    )
  }

  const named = rest.match(/^\[([^\]]+)\](?: cards?)?$/)
  const noun = named
    ? named[1]
    : NOUNS.find(([pattern]) => pattern.test(rest))?.[1]
  if (!noun) return null
  const filters = [...adjectives, ...details].join(', ')
  return [noun + owner, count, filters && `(${filters})`]
    .filter(Boolean)
    .join(' ')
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
    /^(.+?) gains? (.+)$/i,
    (m) => {
      const thai = target(m[1])
      const gains = m[2].split(' and ').map((gain) => {
        const number = gain.match(/^(?:an additional )?\+(\d+) (power|cost)$/i)
        if (number)
          return `${number[2].toLowerCase() === 'power' ? 'พลัง' : 'คอสต์'} +${number[1]}`
        const keyword = gain.match(/^\[([^\]]+)\]$/)
        const label = keyword && KEYWORDS[normaliseTag(keyword[1])]
        return label ? `ได้${label.split(':')[0]}` : null
      })
      return thai && gains.every(Boolean)
        ? `${thai} ${gains.join(' และ')}`
        : null
    },
  ],
  [
    /^(.+)'s base power becomes (\d+)$/i,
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
    /^(.+) cannot be K\.O\.'d( in battle| by (?:your opponent's )?effects)?$/i,
    onTarget(
      (t, m) =>
        `${t} ไม่ถูก K.O.${
          !m[2]
            ? ''
            : /battle/i.test(m[2])
              ? ' จากการแบทเทิล'
              : /opponent/i.test(m[2])
                ? ' ด้วยเอฟเฟกต์ของคู่แข่ง'
                : ' ด้วยเอฟเฟกต์'
        }`
    ),
  ],
  [
    /^(.+) cannot be removed from the field by your opponent's effects$/i,
    onTarget((t) => `${t} ไม่ออกจากสนามด้วยเอฟเฟกต์ของคู่แข่ง`),
  ],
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
]

function applyRules(rules: Rule[], text: string): string | null {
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

  for (const separator of ['; ', ', then ', ', and ', ' and ']) {
    // Try each place, because a target phrase may contain "and" itself.
    for (
      let at = source.indexOf(separator);
      at > 0;
      at = source.indexOf(separator, at + 1)
    ) {
      const first = clause(source.slice(0, at))
      const second = first && clause(source.slice(at + separator.length))
      if (second) return `${first} แล้ว${second}`
    }
  }
  return null
}

function sentence(text: string): string | null {
  let rest = text.trim()
  let prefix = ''

  if (/^Then, /i.test(rest)) {
    prefix = 'จากนั้น'
    rest = rest.slice(6)
  }

  if (/^choose one:?$/i.test(rest)) return `${prefix}เลือก 1 ข้อ`

  const cost = rest.match(/^(You may )?([^:]+):\s*(.+)$/i)
  if (cost) {
    const pay = payment(cost[2])
    const result = sentence(cost[3])
    if (!pay || !result) return null
    return `${prefix}${cost[1] ? 'เลือกจ่ายได้' : 'จ่าย'}: ${pay} → ${result}`
  }

  const instead = rest.match(
    /^If this Character would be (K\.O\.'d|removed from the field by your opponent's effect), you may (.+) instead$/i
  )
  if (instead) {
    const result = clause(instead[2])
    const event = /^K/i.test(instead[1])
      ? 'จะถูก K.O.'
      : 'จะออกจากสนามด้วยเอฟเฟกต์ของคู่แข่ง'
    return result && `${prefix}ถ้าตัวละครนี้${event} เลือก${result} แทนได้`
  }

  const conditional =
    rest.match(/^If (?<when>.+?), (?<then>.+)$/i) ??
    rest.match(/^(?<then>.+) if (?<when>.+)$/i)
  if (conditional?.groups) {
    const when = condition(conditional.groups.when)
    const result = sentence(conditional.groups.then)
    return when && result && `${prefix}ถ้า${when} → ${result}`
  }

  const optional = rest.match(/^You may (.+)$/i)
  if (optional) {
    const result = clause(optional[1])
    return result && `${prefix}เลือก${result}ได้`
  }

  const result = clause(rest)
  return result && prefix + result
}

/** Puts a space between Thai and Latin words, and removes double spaces. */
const tidy = (text: string) =>
  text.replace(/([\u0E00-\u0E7F])(?=[A-Z])/g, '$1 ').replace(/ {2,}/g, ' ')

function splitSentences(body: string): string[] {
  return body
    .split(/(?<!K\.O)\.(?=\s|$|(?:Then|If|This|Your?|Up)\b)|\n|•/)
    .map((part) => part.trim())
    .filter(Boolean)
}

/** Whether the card itself has a Trigger, not only mentions the word. */
export const hasTrigger = (effect: string): boolean =>
  explainEffect(effect).some((block) => block.tags.includes(TIMINGS.trigger))

/** Reminder text such as "(This card can attack ...)", but not "(Bentham)". */
const REMINDER = /\s*\([A-Z][^()]*\s[^()]*\)/g

export function explainEffect(effect: string): EffectBlock[] {
  const text = effect
    .replace(/[’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(REMINDER, '')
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
        blocks.push({ tags, lines: [{ text: keyword, translated: true }] })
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
