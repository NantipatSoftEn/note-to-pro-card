import { useNavigate, Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import { Main } from '@/components/layout/main'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { RenameDeck } from './components/rename-deck'
import { checkDeck, DECK_SIZE, deckSize } from './data/rules'

export function Decks() {
  const cardData = useCards()
  const decks = useCollection((state) => state.decks)
  const createDeck = useCollection((state) => state.createDeck)
  const navigate = useNavigate()

  return (
    <>
      <PageHeader />
      <Main className='space-y-4'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h1 className='text-2xl font-bold tracking-tight'>เด็คของฉัน</h1>
          <Button
            onClick={() =>
              void navigate({
                to: '/decks/$deckId',
                params: { deckId: createDeck() },
              })
            }
          >
            <Plus /> สร้างเด็ค
          </Button>
        </div>
        <CardDataStatus {...cardData} />
        {decks.length === 0 && (
          <p className='py-12 text-center text-muted-foreground'>
            ยังไม่มีเด็ค กดสร้างเด็ค แล้วเริ่มจากเลือกลีดเดอร์
          </p>
        )}
        <ul className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {decks.map((deck) => {
            const leader = deck.leaderId
              ? cardData.byId.get(deck.leaderId)
              : undefined
            const valid = !checkDeck(deck, cardData.byId).some(
              (issue) => issue.level === 'error'
            )
            return (
              <li key={deck.id} className='relative'>
                <Link
                  to='/decks/$deckId'
                  params={{ deckId: deck.id }}
                  className='flex h-full gap-4 rounded-lg border p-3 hover:bg-accent/50'
                >
                  {leader ? (
                    <CardHover card={leader}>
                      <div className='w-24 shrink-0'>
                        <CardFace card={leader} />
                      </div>
                    </CardHover>
                  ) : (
                    <div className='flex aspect-[63/88] w-24 shrink-0 items-center justify-center rounded-lg border border-dashed text-center text-xs text-muted-foreground'>
                      ยังไม่มีลีดเดอร์
                    </div>
                  )}
                  <div className='min-w-0 flex-1 space-y-1'>
                    <h2 className='truncate pe-9 font-semibold'>{deck.name}</h2>
                    <p className='text-sm text-muted-foreground'>
                      {deckSize(deck)}/{DECK_SIZE} ใบ
                      {!cardData.isLoading &&
                        (valid ? ' · พร้อมเล่น' : ' · ยังไม่ครบกติกา')}
                    </p>
                    <p className='line-clamp-3 text-sm'>{deck.note}</p>
                  </div>
                </Link>
                <RenameDeck deck={deck} className='absolute end-1.5 top-1.5' />
              </li>
            )
          })}
        </ul>
      </Main>
    </>
  )
}
