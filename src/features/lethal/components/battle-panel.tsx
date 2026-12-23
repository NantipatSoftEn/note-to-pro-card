import { Button } from '@/components/ui/button'
import { EffectText } from '@/features/cards/components/effect-view'
import { type Cards, powerEvent, powerOf } from '../data/card-rules'
import {
  addBoost,
  addCounters,
  answerAttack,
  closeTrigger,
  eventsByHand,
  findPiece,
  type Game,
  pieceName,
  playFoeEvent,
  resolveBattle,
} from '../data/game'
import { type Piece } from '../data/puzzle'
import { Stepper } from './stepper'

function CardText({ piece, cards }: { piece: Piece; cards: Cards }) {
  return (
    <div className='rounded-md border p-2 text-sm leading-relaxed'>
      <p className='font-semibold'>{pieceName(piece, cards)}</p>
      <EffectText effect={cards.get(piece.cardId)?.effect ?? null} />
    </div>
  )
}

/** The battle that goes on, one step at a time. */
export function BattlePanel({
  game,
  cards,
  onChange,
}: {
  game: Game
  cards: Cards
  onChange: (game: Game) => void
}) {
  const { battle } = game
  const attacker = findPiece(game, battle?.attacker)
  const target = findPiece(game, battle?.target)
  if (!battle) return null

  const boost = (
    <Stepper
      label='พลังเสริมฝั่งรับ'
      value={battle.boost}
      onStep={(by) => onChange(addBoost(game, by * 1000))}
    />
  )
  return (
    <section aria-label='การต่อสู้' className='space-y-3'>
      <div className='grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center'>
        <div>
          <p className='truncate text-xs'>
            {attacker && pieceName(attacker.piece, cards)}
          </p>
          <p className='text-xl font-bold tabular-nums'>
            {attacker && powerOf(attacker.piece, cards, 'me')}
          </p>
        </div>
        <span className='text-sm text-muted-foreground'>ตี</span>
        <div>
          <p className='truncate text-xs'>
            {target && pieceName(target.piece, cards)}
          </p>
          <p className='text-xl font-bold tabular-nums'>
            {target && powerOf(target.piece, cards, 'foe') + battle.boost}
          </p>
        </div>
      </div>

      {battle.step === 'declared' && (
        <>
          <p className='text-sm text-muted-foreground'>
            ถ้ามีเอฟเฟกต์ตอนโจมตี แตะการ์ดแล้วปรับผลก่อน
          </p>
          <Button
            className='w-full'
            onClick={() => onChange(answerAttack(game, cards))}
          >
            ให้คู่แข่งรับ
          </Button>
        </>
      )}

      {battle.step === 'events' && (
        <>
          <p className='text-sm'>
            คู่แข่งมีอีเวนต์ที่ระบบใช้เองไม่ได้ ถ้าจะใช้ ให้กดใช้แล้วปรับผลเอง
          </p>
          {eventsByHand(game, cards).map((piece) => (
            <div key={piece.id} className='space-y-1.5'>
              <CardText piece={piece} cards={cards} />
              <Button
                size='sm'
                variant='outline'
                onClick={() => onChange(playFoeEvent(game, piece.id, cards))}
              >
                ใช้ {pieceName(piece, cards)} (
                {cards.get(piece.cardId)?.cost ?? 0} DON!!)
              </Button>
            </div>
          ))}
          {boost}
          <Button
            className='w-full'
            onClick={() => onChange(addCounters(game, cards))}
          >
            ไปต่อ
          </Button>
        </>
      )}

      {battle.step === 'countered' && (
        <>
          <p className='text-sm'>
            {battle.used.length > 0
              ? `คู่แข่งใช้ ${battle.used.map((piece) => pieceName(piece, cards)).join(', ')}`
              : target?.zone === 'characters' &&
                  game.log.at(-1)?.startsWith('คู่แข่งบล็อก')
                ? 'คู่แข่งบล็อก'
                : 'คู่แข่งไม่ใช้เคาน์เตอร์'}
          </p>
          {battle.used
            .filter((piece) => powerEvent(cards.get(piece.cardId))?.more)
            .map((piece) => (
              <div key={piece.id} className='space-y-1'>
                <CardText piece={piece} cards={cards} />
                <p className='text-xs text-muted-foreground'>
                  ระบบเพิ่มพลังให้แล้ว ผลส่วนที่เหลือปรับเองก่อนไปต่อ
                </p>
              </div>
            ))}
          {boost}
          <Button
            className='w-full'
            onClick={() => onChange(resolveBattle(game, cards))}
          >
            ดูผลการตี
          </Button>
        </>
      )}

      {battle.step === 'trigger' && battle.revealed && (
        <>
          <p className='text-sm'>
            เปิดเจอ Trigger ถ้าคู่แข่งจะใช้ ให้ปรับผลเองก่อนกดใช้
          </p>
          <CardText piece={battle.revealed} cards={cards} />
          <div className='grid grid-cols-2 gap-2'>
            <Button
              variant='outline'
              onClick={() => onChange(closeTrigger(game, false, cards))}
            >
              ไม่ใช้ เข้ามือ
            </Button>
            <Button onClick={() => onChange(closeTrigger(game, true, cards))}>
              ใช้ ลงแทรช
            </Button>
          </div>
        </>
      )}
    </section>
  )
}
