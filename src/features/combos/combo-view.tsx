import { useCallback, useState } from 'react'
import { getRouteApi, Link } from '@tanstack/react-router'
import { ReactFlowProvider } from '@xyflow/react'
import { ChevronLeft, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Main } from '@/components/layout/main'
import { CardSheet } from '@/features/cards/components/card-sheet'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { type Card } from '@/features/cards/data/card'
import { useCards } from '@/features/cards/data/use-cards'
import { ComboBoard } from '@/features/decks/components/combo-board'
import { BoardSides } from './board-sides'
import { useBoards } from './use-boards'

const route = getRouteApi('/_authenticated/combos/$deckId/$comboId')
const noChange = () => {}

/** One board to look at, with a way to the deck page to edit it. */
export function ComboView() {
  const { deckId, comboId } = route.useParams()
  const cardData = useCards()
  const { boards, shared } = useBoards()
  const [opened, setOpened] = useState<Card | null>(null)
  const board = boards.find(
    ({ deck, combo }) => deck.id === deckId && combo.id === comboId
  )
  const own = board?.own.deck
  const foe = board?.foe?.deck
  const inDeck = useCallback(
    (cardId: string, isFoe?: boolean) => {
      const from = isFoe ? foe : own
      // Any card can be the opponent's when its deck is not known.
      return !from || cardId === from.leaderId || cardId in from.cards
    },
    [own, foe]
  )

  return (
    <>
      <PageHeader>
        <Link
          to='/combos'
          className='inline-flex items-center gap-1 text-sm font-medium hover:underline'
        >
          <ChevronLeft className='size-4' /> รายการคอมโบ
        </Link>
      </PageHeader>
      <Main fluid className='flex h-[calc(100svh-4rem)] flex-col gap-3 py-4'>
        {board ? (
          <>
            <div className='flex flex-wrap items-center gap-x-6 gap-y-2'>
              <h1 className='min-w-0 text-xl font-bold wrap-anywhere'>
                {board.combo.name || 'ไม่มีชื่อ'}
              </h1>
              <BoardSides board={board} byId={cardData.byId} />
              <Button asChild className='ms-auto'>
                <Link
                  to={
                    board.isPrivate
                      ? '/decks/$deckId'
                      : '/decks/everyone/$deckId'
                  }
                  params={{ deckId }}
                  search={{ combo: comboId }}
                >
                  <Pencil /> แก้คอมโบ
                </Link>
              </Button>
            </div>
            <CardDataStatus {...cardData} />
            <div className='min-h-0 flex-1 overflow-hidden rounded-xl border bg-card'>
              <ReactFlowProvider>
                <ComboBoard
                  key={comboId}
                  readOnly
                  combo={board.combo}
                  byId={cardData.byId}
                  inDeck={inDeck}
                  onChange={noChange}
                  onOpen={setOpened}
                />
              </ReactFlowProvider>
            </div>
          </>
        ) : shared.isLoading ? (
          <p role='status' className='text-sm text-muted-foreground'>
            กำลังโหลดคอมโบ
          </p>
        ) : shared.isError ? (
          <div role='alert' className='flex items-center gap-3 text-sm'>
            โหลดคอมโบไม่สำเร็จ
            <Button
              size='sm'
              variant='outline'
              onClick={() => void shared.refetch()}
            >
              ลองใหม่
            </Button>
          </div>
        ) : (
          <p className='py-12 text-center'>
            ไม่พบคอมโบนี้ อาจมีคนลบไปแล้ว{' '}
            <Link to='/combos' className='underline'>
              กลับไปรายการคอมโบ
            </Link>
          </p>
        )}
      </Main>
      <CardSheet card={opened} onClose={() => setOpened(null)} />
    </>
  )
}
