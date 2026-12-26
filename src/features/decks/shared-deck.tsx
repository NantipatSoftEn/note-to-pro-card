import { useMemo, useState } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import { Main } from '@/components/layout/main'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { CardSheet } from '@/features/cards/components/card-sheet'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { type Card } from '@/features/cards/data/card'
import { useCards } from '@/features/cards/data/use-cards'
import { DeckCheck } from './components/deck-check'
import { DeckGallery } from './components/deck-gallery'
import { DeckStatsView } from './components/deck-stats'
import { DECK_SIZE, deckRows, deckSize, parseDeckList } from './data/rules'

const route = getRouteApi('/_authenticated/decks/shared')

/** A deck opened from a share link. It is saved only when the user asks. */
export function SharedDeck() {
  const { name = 'เด็คที่แชร์มา', leader, cards = '' } = route.useSearch()
  const navigate = useNavigate()
  const createDeck = useCollection((state) => state.createDeck)
  const cardData = useCards()
  const { byId } = cardData
  const [selected, setSelected] = useState<Card | null>(null)
  const deck = useMemo(
    () => ({
      leaderId: leader ?? null,
      cards: parseDeckList(cards, new Map()).cards,
    }),
    [leader, cards]
  )
  const leaderCard = leader ? byId.get(leader) : undefined

  return (
    <>
      <PageHeader />
      <Main className='space-y-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight wrap-anywhere'>
              {name}
            </h1>
            <p className='text-sm text-muted-foreground'>
              {deckSize(deck)}/{DECK_SIZE} ใบ
            </p>
          </div>
          <Button
            onClick={() =>
              void navigate({
                to: '/decks/$deckId',
                params: { deckId: createDeck({ name, ...deck }) },
              })
            }
          >
            เก็บเข้าเด็คส่วนตัว
          </Button>
        </div>
        <CardDataStatus {...cardData} />
        <div className='grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]'>
          <DeckGallery rows={deckRows(deck, byId)} onOpen={setSelected} />
          <div className='space-y-6 max-lg:-order-1'>
            {leaderCard && (
              <CardHover card={leaderCard}>
                <button
                  type='button'
                  className='block w-32'
                  aria-label={`เปิดลีดเดอร์ ${leaderCard.name}`}
                  onClick={() => setSelected(leaderCard)}
                >
                  <CardFace card={leaderCard} />
                </button>
              </CardHover>
            )}
            {!cardData.isLoading && <DeckCheck deck={deck} byId={byId} />}
            <DeckStatsView deck={deck} byId={byId} />
          </div>
        </div>
      </Main>
      <CardSheet card={selected} onClose={() => setSelected(null)} />
    </>
  )
}
