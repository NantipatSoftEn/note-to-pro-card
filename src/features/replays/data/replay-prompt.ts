import { deckText } from '@/features/decks/lib/matchup-prompt'
import { type Cards } from '@/features/lethal/data/card-rules'
import { ZONES } from '@/features/lethal/data/puzzle'
import { actionText, isQuiet } from './action-text'
import { type Notes, otherSeat, ownerOf, type Replay } from './replay'
import { lastFrames } from './stats'

const who = { me: 'ฉัน', foe: 'คู่แข่ง' }

/** The whole game as a question for an AI chat, without anyone's name. */
export function replayPrompt(replay: Replay, notes: Notes, cards: Cards) {
  // Names are in the decklists above, so the code is enough and is exact.
  const name = (code: string) => code || 'การ์ดไม่ระบุ'
  const deck = (title: string, { leader, cards: list }: Replay['decks'][0]) =>
    deckText(title, { name: leader, leaderId: leader, cards: list }, cards)
  const turns = lastFrames(replay).map((frame) => {
    const lines = replay.actions
      .filter((action) => action.turn === frame.turn && !isQuiet(action))
      .map(
        (action) =>
          `- ${who[ownerOf(replay, action.player)]}: ${actionText(action, name)}`
      )
    const board = ([replay.seat, otherSeat(replay.seat)] as const).map(
      (seat) => {
        const side = frame.sides[seat]
        const zone = (key: (typeof ZONES)[number]) =>
          replay.pool[side.zones[ZONES.indexOf(key)]]
        const codes = (key: 'hand' | 'characters') =>
          zone(key)
            .map(({ code }) => name(code))
            .join(', ') || 'ไม่มี'
        return `- ${who[ownerOf(replay, seat)]}: ไลฟ์ ${zone('life').length} | มือ ${codes('hand')} | ตัวละคร ${codes('characters')} | DON!! พร้อมใช้ ${side.don} นอน ${side.restedDon}`
      }
    )
    const note = notes[frame.turn]?.trim()
    return [
      `### เทิร์น ${frame.turn} (${who[ownerOf(replay, frame.turnPlayer)]})`,
      ...lines,
      'กระดานท้ายเทิร์น',
      ...board,
      ...(note ? [`โน้ตของฉัน: ${note}`] : []),
    ].join('\n')
  })
  const result =
    replay.winner === null
      ? 'ไม่ทราบผล'
      : replay.winner === replay.seat
        ? 'ฉันชนะ'
        : 'ฉันแพ้'
  return [
    'คุณเป็นผู้เล่น One Piece Card Game ระดับแข่งขัน ช่วยวิเคราะห์เกมที่ฉันเล่นจบไปแล้วเกมนี้',
    deck('เด็คของฉัน', replay.decks[replay.seat]),
    deck('เด็คของคู่แข่ง', replay.decks[otherSeat(replay.seat)]),
    `## เกม\nผล: ${result} | ${who[ownerOf(replay, replay.first)]}เล่นก่อน\nมือของคู่แข่งด้านล่างมาจากรีเพลย์ ตอนเล่นจริงฉันมองไม่เห็น`,
    ...turns,
    [
      '## วิธีตอบ',
      'ตอบเป็นภาษาไทย แยกตามหัวข้อนี้',
      '1. จุดเปลี่ยนของเกม: เทิร์นไหน และเพราะอะไร',
      '2. จุดที่ฉันควรเล่นต่างไป: บอกเทิร์น สิ่งที่ทำ และสิ่งที่ควรทำแทน โดยคิดจากข้อมูลที่ฉันเห็นในตอนนั้น',
      '3. การใช้ DON!! และเคาน์เตอร์: คุ้มหรือไม่ ตรงไหน',
      '4. สิ่งที่ควรฝึกหรือปรับในเด็คเมื่อเจอเด็คนี้อีก',
      'ยึดเอฟเฟกต์ตามข้อความด้านบนเท่านั้น อย่าเดาเอฟเฟกต์เอง และเมื่อพูดถึงการ์ดให้บอกชื่อพร้อมรหัส',
    ].join('\n'),
  ].join('\n\n')
}
