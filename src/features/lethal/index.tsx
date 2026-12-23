import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Link2, Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { CardFace } from '@/features/cards/components/card-face'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { missingParts, newPuzzle, type Piece, type Puzzle } from './data/puzzle'
import { useSharePuzzle } from './lib/use-share-puzzle'

/** The saved puzzles, each a turn that has to win the game. */
export function Lethal() {
  const cardData = useCards()
  const puzzles = useCollection((state) => state.puzzles)
  const savePuzzle = useCollection((state) => state.savePuzzle)
  const deletePuzzle = useCollection((state) => state.deletePuzzle)
  const navigate = useNavigate()
  const share = useSharePuzzle()
  const [deleting, setDeleting] = useState<Puzzle | null>(null)

  const create = () => {
    const puzzle = newPuzzle(`โจทย์ ${puzzles.length + 1}`)
    savePuzzle(puzzle)
    void navigate({
      to: '/lethal/$puzzleId/edit',
      params: { puzzleId: puzzle.id },
    })
  }
  const leader = ([piece]: Piece[]) => {
    const card = piece && cardData.byId.get(piece.cardId)
    return card ? (
      <CardFace card={card} />
    ) : (
      <div className='aspect-[63/88] rounded-lg border border-dashed' />
    )
  }

  return (
    <>
      <PageHeader />
      <Main className='space-y-4'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>ฝึกปิดเกม</h1>
            <p className='text-sm text-muted-foreground'>
              จัดสถานการณ์ แล้วหาทางตีให้ชนะภายในเทิร์นนี้
            </p>
          </div>
          <Button onClick={create}>
            <Plus /> สร้างโจทย์
          </Button>
        </div>
        <CardDataStatus {...cardData} />
        {puzzles.length === 0 && (
          <p className='py-12 text-center text-muted-foreground'>
            ยังไม่มีโจทย์ กดสร้างโจทย์ แล้ววางการ์ดของทั้งสองฝั่ง
          </p>
        )}
        <ul className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {puzzles.map((puzzle) => {
            const params = { puzzleId: puzzle.id }
            const ready = missingParts(puzzle).length === 0
            return (
              <li
                key={puzzle.id}
                className='flex flex-col gap-3 rounded-lg border p-3'
              >
                <div className='flex gap-3'>
                  <div className='flex w-32 shrink-0 items-center gap-1 text-xs text-muted-foreground'>
                    <div className='w-14'>{leader(puzzle.me.leader)}</div>
                    VS
                    <div className='w-14'>{leader(puzzle.foe.leader)}</div>
                  </div>
                  <div className='min-w-0 flex-1 space-y-1'>
                    <h2 className='font-semibold wrap-anywhere'>
                      {puzzle.name}
                    </h2>
                    <p className='text-sm text-muted-foreground'>
                      ไลฟ์คู่แข่ง {puzzle.foe.life.length} · มือ{' '}
                      {puzzle.foe.hand.length}
                      {puzzle.solution.length > 0 && ' · มีเฉลย'}
                    </p>
                    <p className='line-clamp-2 text-sm'>{puzzle.note}</p>
                  </div>
                </div>
                <div className='mt-auto flex gap-2'>
                  {ready && (
                    <Button asChild size='sm' className='grow'>
                      <Link to='/lethal/$puzzleId' params={params}>
                        <Play /> เล่น
                      </Link>
                    </Button>
                  )}
                  <Button
                    asChild
                    size='sm'
                    variant='outline'
                    className={ready ? undefined : 'grow'}
                  >
                    <Link to='/lethal/$puzzleId/edit' params={params}>
                      <Pencil /> {ready ? 'แก้' : 'จัดต่อ'}
                    </Link>
                  </Button>
                  {ready && (
                    <Button
                      size='icon'
                      variant='outline'
                      className='size-8'
                      aria-label={`คัดลอกลิงก์ ${puzzle.name}`}
                      onClick={() => void share(puzzle)}
                    >
                      <Link2 />
                    </Button>
                  )}
                  <Button
                    size='icon'
                    variant='outline'
                    className='size-8'
                    aria-label={`ลบ ${puzzle.name}`}
                    onClick={() => setDeleting(puzzle)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      </Main>
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={() => setDeleting(null)}
        title={`ลบโจทย์ ${deleting?.name ?? ''}`}
        desc='โจทย์และเฉลยจะถูกลบจากทุกเครื่องของคุณ'
        cancelBtnText='ยกเลิก'
        confirmText='ลบโจทย์'
        destructive
        handleConfirm={() => {
          if (deleting) deletePuzzle(deleting.id)
          setDeleting(null)
        }}
      />
    </>
  )
}
