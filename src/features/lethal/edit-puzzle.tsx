import { useState } from 'react'
import { getRouteApi, Link } from '@tanstack/react-router'
import { ChevronLeft, Link2, Play } from 'lucide-react'
import { toast } from 'sonner'
import { useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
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
import { PieceInfo, PieceTools } from './components/piece-tools'
import { Stepper } from './components/stepper'
import {
  addPiece,
  findPiece,
  movePiece,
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
  const [active, setActive] = useState<{ owner: Owner; zone: Zone }>({
    owner: 'me',
    zone: 'leader',
  })
  const [selected, setSelected] = useState<string | null>(null)
  const [decks, setDecks] = useState<Record<Owner, string>>({
    me: 'all',
    foe: 'all',
  })
  const place = findPiece(puzzle, selected)
  const missing = missingParts(puzzle)
  const { owner, zone } = active
  const full =
    ZONE_LIMIT[zone] > 1 && puzzle[owner][zone].length >= ZONE_LIMIT[zone]

  /** Saves new cards. The old answer no longer fits them. */
  const saveBoard = (next: Puzzle) => {
    if (next.solution.length > 0)
      toast('ลบเฉลยเดิมแล้ว เพราะการ์ดในโจทย์เปลี่ยน')
    savePuzzle({ ...next, solution: [] })
  }

  return (
    <div className='space-y-4'>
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
      <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]'>
        <div className='space-y-4'>
          <Board
            sides={puzzle}
            cards={byId}
            selected={selected}
            activeZone={place ? undefined : active}
            onPiece={(id) => setSelected(id === selected ? null : id)}
            onZone={(nextOwner, nextZone) => {
              setActive({ owner: nextOwner, zone: nextZone })
              setSelected(null)
            }}
            renderDon={(side) => (
              <div className='flex flex-wrap gap-x-4 gap-y-1'>
                <Stepper
                  label={`DON!! ${ownerLabel[side]}`}
                  value={puzzle[side].don}
                  onStep={(by) =>
                    saveBoard(
                      setDon(puzzle, side, { don: puzzle[side].don + by })
                    )
                  }
                />
              </div>
            )}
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
        </div>
        <div className='h-fit rounded-lg border p-3 lg:sticky lg:top-20 lg:max-h-[calc(100svh-6rem)] lg:overflow-y-auto'>
          {place ? (
            <PieceInfo
              place={place}
              cards={byId}
              onClose={() => setSelected(null)}
            >
              {(place.zone === 'leader' || place.zone === 'characters') && (
                <Stepper
                  label='DON!! ที่ติด'
                  value={place.piece.don}
                  onStep={(by) =>
                    saveBoard(
                      setPiece(puzzle, place.piece.id, {
                        don: Math.min(
                          Math.max(place.piece.don + by, 0),
                          MAX_DON
                        ),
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
            </PieceInfo>
          ) : (
            <section aria-label='เลือกการ์ด' className='space-y-3'>
              <h3 className='font-semibold'>
                ใส่{zoneLabel[zone]}
                {ownerLabel[owner]}
              </h3>
              <p className='text-xs text-muted-foreground'>
                {full
                  ? 'ช่องนี้เต็มแล้ว'
                  : zone === 'life'
                    ? 'ใบแรกคือใบบนสุด จะถูกเปิดก่อน'
                    : 'แตะชื่อช่องบนสนามเพื่อเปลี่ยนช่อง แตะการ์ดบนสนามเพื่อแก้'}
              </p>
              {!full && (
                <CardPicker
                  key={`${owner}-${zone}`}
                  cards={cards}
                  zone={zone}
                  deckId={decks[owner]}
                  onDeckId={(deckId) =>
                    setDecks((current) => ({ ...current, [owner]: deckId }))
                  }
                  onPick={(cardId) =>
                    saveBoard(addPiece(puzzle, cardId, owner, zone))
                  }
                />
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
