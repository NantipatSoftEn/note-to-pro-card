import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { Lock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Main } from '@/components/layout/main'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { BoardSides } from './board-sides'
import { BoardThumb } from './board-thumb'
import { matchesSearch } from './boards'
import { useBoards } from './use-boards'

/** The combos of all decks that the user can see. */
export function Combos() {
  const cardData = useCards()
  const { boards, shared } = useBoards()
  const [search, setSearch] = useState('')
  const shown = boards.filter((board) => matchesSearch(board, search))

  return (
    <>
      <PageHeader />
      <Main className='space-y-4'>
        <div>
          <h1 className='text-2xl font-bold tracking-tight'>รายการคอมโบ</h1>
          <p className='text-sm text-muted-foreground'>
            คอมโบจากเด็คทุกคนและเด็คส่วนตัวของคุณ สร้างคอมโบใหม่ได้ในหน้าเด็ค
          </p>
        </div>
        <CardDataStatus {...cardData} />
        {shared.isLoading && (
          <p role='status' className='text-sm text-muted-foreground'>
            กำลังโหลดคอมโบ
          </p>
        )}
        {shared.isError && (
          <div role='alert' className='flex items-center gap-3 text-sm'>
            โหลดคอมโบจากเด็คทุกคนไม่สำเร็จ
            <Button
              size='sm'
              variant='outline'
              onClick={() => void shared.refetch()}
            >
              ลองใหม่
            </Button>
          </div>
        )}
        {boards.length > 0 && (
          <Input
            type='search'
            aria-label='ค้นหาคอมโบ'
            placeholder='ค้นหาชื่อคอมโบหรือชื่อเด็ค'
            className='max-w-md'
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        )}
        {shown.length === 0 && !shared.isLoading && !shared.isError && (
          <p className='py-12 text-center text-muted-foreground'>
            {boards.length > 0 ? (
              'ไม่พบคอมโบที่ค้นหา'
            ) : (
              <>
                ยังไม่มีคอมโบ{' '}
                <Link to='/decks' className='underline'>
                  เปิดเด็คแล้วกดแท็บคอมโบเพื่อสร้าง
                </Link>
              </>
            )}
          </p>
        )}
        <ul className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
          {shown.map((board) => {
            const { combo, deck, isPrivate } = board
            return (
              <li
                key={`${deck.id} ${combo.id}`}
                className='relative flex flex-col gap-3 rounded-lg border p-3 focus-within:ring-2 focus-within:ring-ring hover:bg-accent/50'
              >
                <BoardThumb combo={combo} byId={cardData.byId} />
                <div className='flex items-start justify-between gap-2'>
                  <h2 className='line-clamp-2 min-w-0 font-semibold wrap-anywhere'>
                    <Link
                      to='/combos/$deckId/$comboId'
                      params={{ deckId: deck.id, comboId: combo.id }}
                      // The whole box opens the board.
                      className='outline-none after:absolute after:inset-0'
                    >
                      {combo.name || 'ไม่มีชื่อ'}
                    </Link>
                  </h2>
                  {isPrivate && (
                    <Badge variant='secondary'>
                      <Lock /> ส่วนตัว
                    </Badge>
                  )}
                </div>
                <BoardSides board={board} byId={cardData.byId} />
              </li>
            )
          })}
        </ul>
      </Main>
    </>
  )
}
