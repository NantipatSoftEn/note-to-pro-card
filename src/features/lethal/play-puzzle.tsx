import { type ReactNode, useState } from 'react'
import { getRouteApi, Link } from '@tanstack/react-router'
import {
  ChevronLeft,
  Flag,
  ListPlus,
  Pencil,
  RotateCcw,
  Undo2,
} from 'lucide-react'
import { toast } from 'sonner'
import { useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Main } from '@/components/layout/main'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { pill } from '@/features/decks/components/pill'
import { BattlePanel } from './components/battle-panel'
import { Board } from './components/board'
import { CardPicker } from './components/card-picker'
import { PieceInfo, PieceTools } from './components/piece-tools'
import { Stepper } from './components/stepper'
import { keywordLabel } from './data/card-rules'
import {
  byHand,
  canAttack,
  canGiveDon,
  declareAttack,
  endTurn,
  findPiece,
  type Game,
  giveDon,
  playCard,
  playProblem,
  startGame,
  targetsOf,
} from './data/game'
import {
  missingParts,
  type Owner,
  ownerLabel,
  type Puzzle,
  type Zone,
  zoneLabel,
} from './data/puzzle'
import { PuzzleMissing } from './edit-puzzle'

const route = getRouteApi('/_authenticated/lethal/$puzzleId/')

export function PlayPuzzle() {
  const { puzzleId } = route.useParams()
  const puzzle = useCollection((state) =>
    state.puzzles.find(({ id }) => id === puzzleId)
  )
  const savePuzzle = useCollection((state) => state.savePuzzle)
  return (
    <PuzzlePage
      puzzle={puzzle}
      actions={
        <Button asChild variant='outline'>
          <Link to='/lethal/$puzzleId/edit' params={{ puzzleId }}>
            <Pencil /> แก้โจทย์
          </Link>
        </Button>
      }
      onSolution={(solution) => {
        if (puzzle) savePuzzle({ ...puzzle, solution })
        toast.success('เก็บเป็นเฉลยแล้ว')
      }}
    />
  )
}

/** The page around a game, which waits for the cards to load. */
export function PuzzlePage({
  puzzle,
  actions,
  onSolution,
}: {
  puzzle: Puzzle | null | undefined
  actions?: ReactNode
  onSolution?: (moves: string[]) => void
}) {
  const cardData = useCards()
  const ready = puzzle && missingParts(puzzle).length === 0
  return (
    <>
      <PageHeader />
      <Main fluid className='space-y-4'>
        {puzzle ? (
          <>
            <div className='flex flex-wrap items-center gap-2'>
              <Button asChild size='icon' variant='ghost'>
                <Link to='/lethal' aria-label='โจทย์ทั้งหมด'>
                  <ChevronLeft />
                </Link>
              </Button>
              <div className='min-w-0 flex-1'>
                <h1 className='text-xl font-bold wrap-anywhere'>
                  {puzzle.name}
                </h1>
                <p className='text-sm whitespace-pre-wrap text-muted-foreground'>
                  {puzzle.note || 'ตีให้ชนะภายในเทิร์นนี้'}
                </p>
              </div>
              {actions}
            </div>
            <CardDataStatus {...cardData} />
            {!ready && (
              <p>
                ยังเล่นไม่ได้ ต้องใส่{missingParts(puzzle).join(' และ')}ก่อน
              </p>
            )}
            {ready && !cardData.isLoading && (
              <Table
                key={puzzle.id}
                puzzle={puzzle}
                cardData={cardData}
                onSolution={onSolution}
              />
            )}
          </>
        ) : (
          <PuzzleMissing />
        )}
      </Main>
    </>
  )
}

const ADD_ZONES: Zone[] = ['hand', 'characters', 'life', 'trash']

function Table({
  puzzle,
  cardData: { cards, byId },
  onSolution,
}: {
  puzzle: Puzzle
  cardData: ReturnType<typeof useCards>
  onSolution?: (moves: string[]) => void
}) {
  const [history, setHistory] = useState(() => [startGame(puzzle)])
  const [selected, setSelected] = useState<string | null>(null)
  const [givingDon, setGivingDon] = useState(false)
  const [adding, setAdding] = useState<{ owner: Owner; zone: Zone } | null>(
    null
  )
  const [deckId, setDeckId] = useState('all')
  const [showsAnswer, setShowsAnswer] = useState(false)

  const game = history[history.length - 1]
  const place = findPiece(game, selected)
  const targets = selected ? targetsOf(game, selected, byId) : []
  const free = !game.battle && !game.result
  const isGiving = givingDon && free && game.me.don > 0

  const act = (next: Game) => {
    if (next !== game) setHistory([...history, next])
  }
  const goTo = (steps: Game[]) => {
    setHistory(steps)
    setSelected(null)
    setGivingDon(false)
  }
  const tapPiece = (id: string) => {
    if (selected && targets.includes(id)) {
      act(declareAttack(game, selected, id, byId))
      setSelected(null)
    } else if (isGiving && canGiveDon(game, id)) act(giveDon(game, id, byId))
    else setSelected(id === selected ? null : id)
  }

  const isMine = place?.owner === 'me'
  const problem =
    isMine && place.zone === 'hand'
      ? playProblem(game, place.piece.id, byId)
      : null

  return (
    <div className='grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]'>
      <Board
        sides={game}
        cards={byId}
        selected={selected}
        targets={targets}
        fighting={game.battle ? [game.battle.attacker, game.battle.target] : []}
        onPiece={tapPiece}
        renderDon={(owner) => {
          const { don, restedDon } = game[owner]
          const text = `DON!! ${don} พร้อมใช้${restedDon ? ` · ${restedDon} นอน` : ''}`
          return owner === 'me' ? (
            <button
              type='button'
              aria-pressed={isGiving}
              disabled={!free || don === 0}
              className={pill(isGiving)}
              onClick={() => {
                setGivingDon(!isGiving)
                setSelected(null)
              }}
            >
              {isGiving ? `แตะการ์ดที่จะติด · เหลือ ${don}` : text}
            </button>
          ) : (
            <span className='text-sm text-muted-foreground'>{text}</span>
          )
        }}
      />

      <div className='z-10 h-fit space-y-4 rounded-lg border bg-background p-3 max-lg:sticky max-lg:bottom-2 max-lg:max-h-[45svh] max-lg:overflow-y-auto max-lg:shadow-lg lg:sticky lg:top-20 lg:max-h-[calc(100svh-6rem)] lg:overflow-y-auto'>
        <div className='flex flex-wrap gap-2'>
          <Button
            size='sm'
            variant='outline'
            disabled={history.length === 1}
            onClick={() => goTo(history.slice(0, -1))}
          >
            <Undo2 /> ย้อนกลับ
          </Button>
          <Button
            size='sm'
            variant='outline'
            disabled={history.length === 1}
            onClick={() => goTo(history.slice(0, 1))}
          >
            <RotateCcw /> เริ่มใหม่
          </Button>
          <Button
            size='sm'
            variant='outline'
            disabled={!free}
            onClick={() => {
              act(endTurn(game))
              setSelected(null)
            }}
          >
            <Flag /> จบเทิร์น
          </Button>
        </div>

        {game.result && (
          <div role='status' className='space-y-2 rounded-md border p-3'>
            <p className='text-lg font-bold'>
              {game.result === 'won' ? 'ปิดเกมสำเร็จ' : 'ยังปิดเกมไม่ได้'}
            </p>
            {game.result === 'failed' && (
              <p className='text-sm'>
                คู่แข่งเหลือไลฟ์ {game.foe.life.length} ใบ
                ลองย้อนกลับหรือเริ่มใหม่
              </p>
            )}
            {game.result === 'won' && onSolution && (
              <Button size='sm' onClick={() => onSolution(game.log)}>
                {puzzle.solution.length > 0
                  ? 'เก็บแทนเฉลยเดิม'
                  : 'เก็บเป็นเฉลย'}
              </Button>
            )}
          </div>
        )}

        <BattlePanel game={game} cards={byId} onChange={act} />

        {place ? (
          <PieceInfo
            place={place}
            cards={byId}
            onClose={() => setSelected(null)}
          >
            {isMine && canAttack(game, place.piece.id, byId) && (
              <p className='text-sm font-medium'>
                {targets.length > 0
                  ? 'แตะเป้าที่มีกรอบแดงเพื่อโจมตี'
                  : 'ไม่มีเป้าให้โจมตี'}
              </p>
            )}
            {isMine && canGiveDon(game, place.piece.id) && (
              <Button
                size='sm'
                variant='outline'
                onClick={() => act(giveDon(game, place.piece.id, byId))}
              >
                ติด DON!! +1000 (เหลือ {game.me.don})
              </Button>
            )}
            {isMine && place.zone === 'hand' && (
              <div className='flex items-center gap-2'>
                <Button
                  size='sm'
                  disabled={problem !== null}
                  onClick={() => act(playCard(game, place.piece.id, byId))}
                >
                  ใช้การ์ด ({byId.get(place.piece.cardId)?.cost ?? 0} DON!!)
                </Button>
                {problem && (
                  <span className='text-xs text-muted-foreground'>
                    {problem}
                  </span>
                )}
              </div>
            )}
            <details open={game.battle !== null || undefined}>
              <summary className='cursor-pointer text-sm text-muted-foreground'>
                ปรับผลเอฟเฟกต์เอง
              </summary>
              <div className='pt-3'>
                <PieceTools
                  place={place}
                  cards={byId}
                  onPower={(by) =>
                    act(byHand.power(game, place.piece.id, by, byId))
                  }
                  onRested={(rested) =>
                    act(byHand.rested(game, place.piece.id, rested, byId))
                  }
                  onKeyword={(keyword, on) =>
                    act(
                      byHand.keyword(
                        game,
                        place.piece.id,
                        keyword,
                        keywordLabel[keyword],
                        on,
                        byId
                      )
                    )
                  }
                  onMove={(owner, zone) =>
                    act(byHand.move(game, place.piece.id, owner, zone, byId))
                  }
                />
              </div>
            </details>
          </PieceInfo>
        ) : (
          free && (
            <p className='text-sm text-muted-foreground'>
              แตะลีดเดอร์หรือตัวละครของเรา แล้วแตะเป้าเพื่อโจมตี
              แตะการ์ดในมือเพื่อใช้
            </p>
          )
        )}

        <details>
          <summary className='cursor-pointer text-sm text-muted-foreground'>
            ปรับ DON!! หรือเพิ่มการ์ดจากเอฟเฟกต์
          </summary>
          <div className='space-y-2 pt-3'>
            {(['me', 'foe'] as const).map((owner) => (
              <div key={owner} className='space-y-1'>
                <Stepper
                  label={`DON!! พร้อมใช้ ${ownerLabel[owner]}`}
                  value={game[owner].don}
                  onStep={(by) =>
                    act(byHand.don(game, owner, { don: game[owner].don + by }))
                  }
                />
                <Stepper
                  label={`DON!! นอน ${ownerLabel[owner]}`}
                  value={game[owner].restedDon}
                  onStep={(by) =>
                    act(
                      byHand.don(game, owner, {
                        restedDon: game[owner].restedDon + by,
                      })
                    )
                  }
                />
              </div>
            ))}
            <Button
              size='sm'
              variant='outline'
              onClick={() => setAdding({ owner: 'me', zone: 'hand' })}
            >
              <ListPlus /> เพิ่มการ์ด
            </Button>
          </div>
        </details>

        {game.log.length > 0 && <Moves title='ลำดับที่เล่น' moves={game.log} />}
        {puzzle.solution.length > 0 &&
          (showsAnswer ? (
            <Moves title='เฉลย' moves={puzzle.solution} />
          ) : (
            <Button
              size='sm'
              variant='outline'
              onClick={() => setShowsAnswer(true)}
            >
              ดูเฉลย
            </Button>
          ))}
      </div>

      <Dialog
        open={adding !== null}
        onOpenChange={(open) => !open && setAdding(null)}
      >
        <DialogContent
          aria-describedby={undefined}
          className='max-h-[90svh] overflow-y-auto sm:max-w-xl'
        >
          <DialogHeader>
            <DialogTitle>เพิ่มการ์ดจากเอฟเฟกต์</DialogTitle>
          </DialogHeader>
          {adding && (
            <>
              <div className='flex flex-wrap gap-1.5'>
                {(['me', 'foe'] as const).map((owner) => (
                  <button
                    key={owner}
                    type='button'
                    aria-pressed={adding.owner === owner}
                    className={pill(adding.owner === owner)}
                    onClick={() => setAdding({ ...adding, owner })}
                  >
                    {ownerLabel[owner]}
                  </button>
                ))}
                {ADD_ZONES.map((zone) => (
                  <button
                    key={zone}
                    type='button'
                    aria-pressed={adding.zone === zone}
                    className={pill(adding.zone === zone)}
                    onClick={() => setAdding({ ...adding, zone })}
                  >
                    {zoneLabel[zone]}
                  </button>
                ))}
              </div>
              <CardPicker
                cards={cards}
                zone={adding.zone}
                deckId={deckId}
                onDeckId={setDeckId}
                onPick={(cardId) => {
                  act(byHand.add(game, cardId, adding.owner, adding.zone, byId))
                  setAdding(null)
                }}
              />
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Moves({ title, moves }: { title: string; moves: string[] }) {
  return (
    <section aria-label={title}>
      <h3 className='text-sm font-semibold'>{title}</h3>
      <ol className='list-decimal space-y-0.5 ps-6 text-sm'>
        {moves.map((move, i) => (
          <li key={i}>{move}</li>
        ))}
      </ol>
    </section>
  )
}
