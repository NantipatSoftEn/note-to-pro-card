import { type ReactNode, useState } from 'react'
import { getRouteApi, Link } from '@tanstack/react-router'
import {
  ChevronLeft,
  Flag,
  ListPlus,
  Pencil,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
} from 'lucide-react'
import { toast } from 'sonner'
import { useCollection } from '@/stores/collection-store'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Main } from '@/components/layout/main'
import { CardDataStatus } from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { pill } from '@/features/decks/components/pill'
import { BattlePanel } from './components/battle-panel'
import { Board } from './components/board'
import { CardPicker } from './components/card-picker'
import { DonSteppers } from './components/don-steppers'
import { FloatingPanel } from './components/floating-panel'
import { PieceInfo, PieceTools } from './components/piece-tools'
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
  pileOf,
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
  dropName,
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
  const isPlaying = ready && !cardData.isLoading
  if (!puzzle)
    return (
      <Main fluid>
        <PuzzleMissing />
      </Main>
    )
  /** The line above the board, with the buttons of the game when it is on. */
  const heading = (buttons?: ReactNode) => (
    <div className='flex flex-wrap items-center gap-2'>
      <Button asChild size='icon' variant='ghost'>
        <Link to='/lethal' aria-label='โจทย์ทั้งหมด'>
          <ChevronLeft />
        </Link>
      </Button>
      <div className='min-w-48 flex-1'>
        <h1 className='leading-tight font-bold wrap-anywhere'>{puzzle.name}</h1>
        <p className='text-xs whitespace-pre-wrap text-muted-foreground'>
          {puzzle.note || 'ตีให้ชนะภายในเทิร์นนี้'}
        </p>
      </div>
      {buttons}
      {actions}
    </div>
  )
  return (
    <Main fluid className='space-y-3 py-3'>
      {!isPlaying && heading()}
      <CardDataStatus {...cardData} />
      {!ready && (
        <p>ยังเล่นไม่ได้ ต้องใส่{missingParts(puzzle).join(' และ')}ก่อน</p>
      )}
      {isPlaying && (
        <Table
          key={puzzle.id}
          puzzle={puzzle}
          cardData={cardData}
          heading={heading}
          onSolution={onSolution}
        />
      )}
    </Main>
  )
}

const ADD_ZONES: Zone[] = ['hand', 'characters', 'life', 'trash']

function Table({
  puzzle,
  cardData: { cards, byId },
  heading,
  onSolution,
}: {
  puzzle: Puzzle
  cardData: ReturnType<typeof useCards>
  heading: (buttons: ReactNode) => ReactNode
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
  const tapPiece = (id: string) => {
    if (selected && targets.includes(id)) {
      act(declareAttack(game, selected, id, byId))
      setSelected(null)
    } else if (isGiving && canGiveDon(game, id)) act(giveDon(game, id, byId))
    else setSelected(id === selected ? null : id)
  }

  const clearChoice = () => {
    setSelected(null)
    setGivingDon(false)
  }
  const goTo = (steps: Game[]) => {
    setHistory(steps)
    clearChoice()
  }
  const dropsOf = (source: string) => {
    if (source === 'don-me')
      return [...game.me.leader, ...game.me.characters]
        .map(({ id }) => id)
        .filter((id) => canGiveDon(game, id))
    const from = findPiece(game, source)
    if (from?.owner !== 'me') return []
    // Any part of our mat will do, because the card knows its place.
    if (from.zone === 'hand') return [dropName('me', 'mat')]
    return targetsOf(game, source, byId)
  }
  const dropOn = (source: string, drop: string) => {
    if (source === 'don-me') act(giveDon(game, drop, byId))
    else if (drop === dropName('me', 'mat')) {
      const reason = playProblem(game, source, byId)
      if (reason) toast.error(reason)
      else act(playCard(game, source, byId))
    } else act(declareAttack(game, source, drop, byId))
  }

  const isMine = place?.owner === 'me'
  const problem =
    isMine && place.zone === 'hand'
      ? playProblem(game, place.piece.id, byId)
      : null

  const battle = game.battle
  const panel = place ? (
    <FloatingPanel
      pieceId={place.piece.id}
      label='การ์ดที่เลือก'
      onClose={() => setSelected(null)}
    >
      <PieceInfo
        place={place}
        cards={byId}
        pile={pileOf(game, place)}
        onPiece={setSelected}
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
              <span className='text-xs text-muted-foreground'>{problem}</span>
            )}
          </div>
        )}
        <details open={battle !== null || undefined}>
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
        {battle && (
          <Button
            size='sm'
            className='w-full'
            onClick={() => setSelected(null)}
          >
            กลับไปที่การต่อสู้
          </Button>
        )}
      </PieceInfo>
    </FloatingPanel>
  ) : battle ? (
    <FloatingPanel pieceId={battle.attacker} label='การต่อสู้'>
      <BattlePanel game={game} cards={byId} onChange={act} />
    </FloatingPanel>
  ) : null

  return (
    // Leaves room to scroll the board clear of the panel on small screens.
    <div className={cn('space-y-3', panel && 'max-md:pb-[48svh]')}>
      {heading(
        <>
          <Button
            variant='outline'
            disabled={history.length === 1}
            onClick={() => goTo(history.slice(0, -1))}
          >
            <Undo2 /> ย้อนกลับ
          </Button>
          <Button
            variant='outline'
            disabled={history.length === 1}
            onClick={() => goTo(history.slice(0, 1))}
          >
            <RotateCcw /> เริ่มใหม่
          </Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant='outline'>
                <SlidersHorizontal /> ปรับเอง
              </Button>
            </PopoverTrigger>
            <PopoverContent align='start' className='w-80 space-y-2'>
              <p className='text-sm text-muted-foreground'>
                สำหรับเอฟเฟกต์ที่เพิ่ม DON!! หรือจั่วการ์ด
              </p>
              {(['me', 'foe'] as const).map((owner) => (
                <DonSteppers
                  key={owner}
                  owner={owner}
                  side={game[owner]}
                  onChange={(part) => act(byHand.don(game, owner, part))}
                />
              ))}
              <Button
                size='sm'
                variant='outline'
                onClick={() => setAdding({ owner: 'me', zone: 'hand' })}
              >
                <ListPlus /> เพิ่มการ์ด
              </Button>
            </PopoverContent>
          </Popover>
          <Button
            variant='outline'
            disabled={!free}
            onClick={() => {
              act(endTurn(game))
              setSelected(null)
            }}
          >
            <Flag /> จบเทิร์น
          </Button>
        </>
      )}

      <Board
        sides={game}
        cards={byId}
        selected={selected}
        targets={targets}
        fighting={battle ? [battle.attacker, battle.target] : []}
        motion={{ at: history.length }}
        onPiece={tapPiece}
        note={
          <p
            className='text-xs text-muted-foreground empty:hidden @3xl/table:max-w-44'
            aria-live='polite'
          >
            {isGiving
              ? `แตะการ์ดของเราที่จะติด DON!! เหลือ ${game.me.don}`
              : free &&
                !place &&
                'ลากการ์ดของเราไปที่เป้าเพื่อโจมตี ลาก DON!! ไปใส่การ์ด หรือลากการ์ดจากมือลงสนาม จะแตะเลือกแทนก็ได้ (บนจอสัมผัส แตะค้างแล้วลาก)'}
          </p>
        }
        drag={{ dropsOf, onStart: clearChoice, onDrop: dropOn }}
        hint={<span className='rounded bg-white/20 px-1.5'>เทิร์น</span>}
        don={
          free && game.me.don > 0
            ? {
                me: {
                  active: isGiving,
                  onClick: () => {
                    setGivingDon(!isGiving)
                    setSelected(null)
                  },
                },
              }
            : undefined
        }
      >
        {game.result && (
          <div
            role='status'
            className='absolute top-1/2 left-1/2 z-30 w-72 max-w-[90%] -translate-1/2 space-y-2 rounded-xl border bg-popover p-4 text-center text-popover-foreground shadow-2xl'
          >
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
      </Board>
      {panel}

      <div className='grid gap-4 md:grid-cols-2'>
        {game.log.length > 0 && <Moves title='ลำดับที่เล่น' moves={game.log} />}
        {puzzle.solution.length > 0 &&
          (showsAnswer ? (
            <Moves title='เฉลย' moves={puzzle.solution} />
          ) : (
            <Button
              size='sm'
              variant='outline'
              className='w-fit'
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
