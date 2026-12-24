import { useState } from 'react'
import { getRouteApi, Link } from '@tanstack/react-router'
import { ChevronLeft, Link2, Play } from 'lucide-react'
import { toast } from 'sonner'
import { useCollection } from '@/stores/collection-store'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Main } from '@/components/layout/main'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { pill } from '@/features/decks/components/pill'
import { Board } from './components/board'
import { CardPicker } from './components/card-picker'
import { DonSteppers } from './components/don-steppers'
import { FloatingPanel } from './components/floating-panel'
import { PieceInfo, PieceTools } from './components/piece-tools'
import { Stepper } from './components/stepper'
import {
  addPiece,
  findPiece,
  movePiece,
  pileOf,
  removePiece,
  setDon,
  setPiece,
} from './data/game'
import {
  MAX_DON,
  missingParts,
  type Owner,
  ownerLabel,
  type Puzzle,
  type Zone,
  ZONE_LIMIT,
  zoneLabel,
} from './data/puzzle'
import { useSharePuzzle } from './lib/use-share-puzzle'

const route = getRouteApi('/_authenticated/lethal/$puzzleId/edit')

export function EditPuzzle() {
  const { puzzleId } = route.useParams()
  const puzzle = useCollection((state) =>
    state.puzzles.find(({ id }) => id === puzzleId)
  )
  return (
    <>
      <PageHeader />
      <Main fluid>
        {puzzle ? <PuzzleEditor puzzle={puzzle} /> : <PuzzleMissing />}
      </Main>
    </>
  )
}

export function PuzzleMissing() {
  return (
    <div className='space-y-4 py-12 text-center'>
      <p className='text-muted-foreground'>ไม่พบโจทย์นี้ อาจถูกลบไปแล้ว</p>
      <Button asChild variant='outline'>
        <Link to='/lethal'>ไปที่โจทย์ทั้งหมด</Link>
      </Button>
    </div>
  )
}

/** Lays out both sides. Every change is saved at once. */
export function PuzzleEditor({ puzzle }: { puzzle: Puzzle }) {
  const cardData = useCards()
  const { cards, byId } = cardData
  const savePuzzle = useCollection((state) => state.savePuzzle)
  const share = useSharePuzzle()
  /** The place that cards are being added to, and how many went in. */
  const [adding, setAdding] = useState<{
    owner: Owner
    zone: Zone
    added: number
  } | null>(null)
  const [donOf, setDonOf] = useState<Owner | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [decks, setDecks] = useState<Record<Owner, string>>({
    me: 'all',
    foe: 'all',
  })
  const place = findPiece(puzzle, selected)
  const missing = missingParts(puzzle)

  /** Saves new cards. The old answer no longer fits them. */
  const saveBoard = (next: Puzzle) => {
    if (next.solution.length > 0)
      toast('ลบเฉลยเดิมแล้ว เพราะการ์ดในโจทย์เปลี่ยน')
    savePuzzle({ ...next, solution: [] })
  }
  const addCard = (cardId: string) => {
    if (!adding) return
    const { owner, zone, added } = adding
    const next = addPiece(puzzle, cardId, owner, zone)
    saveBoard(next)
    const isFull = next[owner][zone].length >= ZONE_LIMIT[zone]
    setAdding(isFull ? null : { ...adding, added: added + 1 })
  }
  const donAction = (owner: Owner) => ({
    active: donOf === owner,
    onClick: () => {
      setDonOf(donOf === owner ? null : owner)
      setSelected(null)
    },
  })

  return (
    <div className={cn('space-y-4', (place || donOf) && 'max-md:pb-[48svh]')}>
      <div className='flex flex-wrap items-center gap-2'>
        <Button asChild size='icon' variant='ghost'>
          <Link to='/lethal' aria-label='โจทย์ทั้งหมด'>
            <ChevronLeft />
          </Link>
        </Button>
        <Input
          aria-label='ชื่อโจทย์'
          className='min-w-40 flex-1 font-semibold'
          maxLength={200}
          value={puzzle.name}
          onChange={(event) =>
            savePuzzle({ ...puzzle, name: event.target.value })
          }
        />
        <span className='text-xs text-muted-foreground'>บันทึกอัตโนมัติ</span>
        <Button
          variant='outline'
          disabled={missing.length > 0}
          onClick={() => void share(puzzle)}
        >
          <Link2 /> แชร์
        </Button>
        {missing.length > 0 ? (
          <Button disabled>
            <Play /> เล่น
          </Button>
        ) : (
          <Button asChild>
            <Link to='/lethal/$puzzleId' params={{ puzzleId: puzzle.id }}>
              <Play /> เล่น
            </Link>
          </Button>
        )}
      </div>
      <CardDataStatus {...cardData} />
      {missing.length > 0 && (
        <p className='text-sm'>
          ยังเล่นไม่ได้ ต้องใส่{missing.join(' และ')}ก่อน
        </p>
      )}
      <Board
        sides={puzzle}
        cards={byId}
        selected={selected}
        onPiece={(id) => {
          setSelected(id === selected ? null : id)
          setDonOf(null)
        }}
        onSlot={(owner, zone) => {
          setAdding({ owner, zone, added: 0 })
          setSelected(null)
          setDonOf(null)
        }}
        don={{ me: donAction('me'), foe: donAction('foe') }}
      />
      <Textarea
        aria-label='คำอธิบายโจทย์'
        placeholder='คำอธิบายโจทย์ เช่น เงื่อนไขหรือคำใบ้'
        maxLength={2000}
        value={puzzle.note}
        onChange={(event) =>
          savePuzzle({ ...puzzle, note: event.target.value })
        }
      />

      {donOf && (
        <FloatingPanel
          pieceId={`don-${donOf}`}
          label={`DON!! ${ownerLabel[donOf]}`}
          onClose={() => setDonOf(null)}
        >
          <div className='space-y-3'>
            <DonSteppers
              owner={donOf}
              side={puzzle[donOf]}
              onChange={(part) => saveBoard(setDon(puzzle, donOf, part))}
            />
            <Button size='sm' className='w-full' onClick={() => setDonOf(null)}>
              เสร็จ
            </Button>
          </div>
        </FloatingPanel>
      )}

      {place && (
        <FloatingPanel
          pieceId={place.piece.id}
          label='การ์ดที่เลือก'
          onClose={() => setSelected(null)}
        >
          <PieceInfo
            place={place}
            cards={byId}
            pile={pileOf(puzzle, place)}
            onPiece={setSelected}
            onClose={() => setSelected(null)}
          >
            {(place.zone === 'leader' || place.zone === 'characters') && (
              <Stepper
                label='DON!! ที่ติด'
                value={place.piece.don}
                onStep={(by) =>
                  saveBoard(
                    setPiece(puzzle, place.piece.id, {
                      don: Math.min(Math.max(place.piece.don + by, 0), MAX_DON),
                    })
                  )
                }
              />
            )}
            {place.zone === 'characters' && place.owner === 'me' && (
              <button
                type='button'
                aria-pressed={place.piece.fresh}
                className={pill(place.piece.fresh)}
                onClick={() =>
                  saveBoard(
                    setPiece(puzzle, place.piece.id, {
                      fresh: !place.piece.fresh,
                    })
                  )
                }
              >
                เพิ่งลงเทิร์นนี้ ต้องมี Rush ถึงตีได้
              </button>
            )}
            <PieceTools
              place={place}
              cards={byId}
              onPower={(by) =>
                saveBoard(
                  setPiece(puzzle, place.piece.id, {
                    power: place.piece.power + by,
                  })
                )
              }
              onRested={(rested) =>
                saveBoard(setPiece(puzzle, place.piece.id, { rested }))
              }
              onKeyword={(keyword, on) =>
                saveBoard(
                  setPiece(puzzle, place.piece.id, {
                    keywords: { ...place.piece.keywords, [keyword]: on },
                  })
                )
              }
              onMove={(toOwner, toZone) =>
                saveBoard(movePiece(puzzle, place.piece.id, toOwner, toZone))
              }
            />
            <div className='flex flex-wrap gap-2'>
              {ZONE_LIMIT[place.zone] === 1 && (
                <Button
                  size='sm'
                  variant='outline'
                  onClick={() => {
                    setAdding({
                      owner: place.owner,
                      zone: place.zone,
                      added: 0,
                    })
                    setSelected(null)
                  }}
                >
                  เปลี่ยน{zoneLabel[place.zone]}
                </Button>
              )}
              <Button
                variant='destructive'
                size='sm'
                onClick={() => {
                  saveBoard(removePiece(puzzle, place.piece.id))
                  setSelected(null)
                }}
              >
                เอาออกจากโจทย์
              </Button>
            </div>
          </PieceInfo>
        </FloatingPanel>
      )}

      <Dialog
        open={adding !== null}
        onOpenChange={(open) => !open && setAdding(null)}
      >
        <DialogContent
          aria-describedby={undefined}
          className='flex h-[85svh] flex-col sm:max-w-2xl'
        >
          {adding && (
            <>
              <DialogHeader>
                <DialogTitle>
                  ใส่{zoneLabel[adding.zone]}
                  {ownerLabel[adding.owner]}
                </DialogTitle>
              </DialogHeader>
              <div className='-mx-2 min-h-0 flex-1 overflow-y-auto px-2 py-1'>
                <CardPicker
                  cards={cards}
                  zone={adding.zone}
                  deckId={decks[adding.owner]}
                  onDeckId={(deckId) =>
                    setDecks((current) => ({
                      ...current,
                      [adding.owner]: deckId,
                    }))
                  }
                  onPick={addCard}
                />
              </div>
              {ZONE_LIMIT[adding.zone] > 1 && (
                <DialogFooter className='items-center'>
                  <p
                    aria-live='polite'
                    className='me-auto text-sm text-muted-foreground'
                  >
                    {adding.added > 0
                      ? `ใส่เพิ่มแล้ว ${adding.added} ใบ`
                      : adding.zone === 'life'
                        ? 'ใบที่ใส่ก่อนอยู่บนสุด จะถูกเปิดก่อน'
                        : 'แตะได้หลายใบติดกัน'}
                  </p>
                  <Button onClick={() => setAdding(null)}>เสร็จ</Button>
                </DialogFooter>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
