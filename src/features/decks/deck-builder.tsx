import { useMemo, useState } from 'react'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { LayoutGrid, List, Minus, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { type Deck, useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { CardBrowser } from '@/features/cards/components/card-browser'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { CardSheet } from '@/features/cards/components/card-sheet'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { type Card, typeLabel } from '@/features/cards/data/card'
import { useCards } from '@/features/cards/data/use-cards'
import { DeckCheck } from './components/deck-check'
import { DeckGallery } from './components/deck-gallery'
import { DeckListDialog } from './components/deck-list-dialog'
import { DeckStatsView } from './components/deck-stats'
import { RenameDeck } from './components/rename-deck'
import { ShareDeck } from './components/share-deck'
import {
  DECK_SIZE,
  deckRows,
  deckSize,
  matchesLeader,
  maxCopies,
} from './data/rules'

const route = getRouteApi('/_authenticated/decks/$deckId')

function Copies({
  deck,
  id,
  card,
}: {
  deck: Deck
  id: string
  card: Card | undefined
}) {
  const setCopies = useCollection((state) => state.setCopies)
  const copies = deck.cards[id] ?? 0
  const name = card?.name ?? id
  return (
    <div className='flex shrink-0 items-center gap-1'>
      <Button
        size='icon'
        variant='outline'
        className='size-8'
        aria-label={`ลด ${name}`}
        disabled={copies === 0}
        onClick={() => setCopies(deck.id, id, copies - 1)}
      >
        <Minus />
      </Button>
      <span className='w-7 text-center text-sm font-semibold tabular-nums'>
        {copies}
      </span>
      <Button
        size='icon'
        variant='outline'
        className='size-8'
        aria-label={`เพิ่ม ${name}`}
        disabled={copies >= maxCopies(card)}
        onClick={() => setCopies(deck.id, id, copies + 1)}
      >
        <Plus />
      </Button>
    </div>
  )
}

function DeckPanel({
  deck,
  byId,
  onOpen,
}: {
  deck: Deck
  byId: Map<string, Card>
  onOpen: (card: Card) => void
}) {
  const updateDeck = useCollection((state) => state.updateDeck)
  const leader = deck.leaderId ? byId.get(deck.leaderId) : undefined
  const rows = deckRows(deck, byId)
  const [view, setView] = useState<'pictures' | 'list'>('pictures')

  return (
    <div className='space-y-6'>
      <div className='flex items-center gap-4'>
        {leader ? (
          <CardHover card={leader}>
            <button
              type='button'
              className='w-24 shrink-0'
              aria-label={`เปิดลีดเดอร์ ${leader.name}`}
              onClick={() => onOpen(leader)}
            >
              <CardFace card={leader} />
            </button>
          </CardHover>
        ) : (
          <div className='flex aspect-[63/88] w-24 shrink-0 items-center justify-center rounded-lg border border-dashed text-center text-xs text-muted-foreground'>
            {deck.leaderId ?? 'เลือกลีดเดอร์'}
          </div>
        )}
        <div className='space-y-2'>
          <p className='text-3xl font-bold tabular-nums'>
            {deckSize(deck)}
            <span className='text-base font-normal text-muted-foreground'>
              /{DECK_SIZE} ใบ
            </span>
          </p>
          {deck.leaderId && (
            <Button
              size='sm'
              variant='outline'
              onClick={() => updateDeck(deck.id, { leaderId: null })}
            >
              เปลี่ยนลีดเดอร์
            </Button>
          )}
        </div>
      </div>

      <DeckCheck deck={deck} byId={byId} />

      {rows.length > 0 && (
        <>
          <section className='space-y-3'>
            <div className='flex items-center justify-between'>
              <h2 className='text-sm font-medium'>การ์ดในเด็ค</h2>
              <div className='flex gap-1'>
                <Button
                  size='sm'
                  variant={view === 'pictures' ? 'secondary' : 'ghost'}
                  aria-pressed={view === 'pictures'}
                  onClick={() => setView('pictures')}
                >
                  <LayoutGrid /> รูป
                </Button>
                <Button
                  size='sm'
                  variant={view === 'list' ? 'secondary' : 'ghost'}
                  aria-pressed={view === 'list'}
                  onClick={() => setView('list')}
                >
                  <List /> รายการ
                </Button>
              </div>
            </div>
            {view === 'pictures' ? (
              <DeckGallery rows={rows} onOpen={onOpen} />
            ) : (
              <ul className='divide-y'>
                {rows.map(({ id, card }) => (
                  <li key={id} className='flex items-center gap-3 py-2'>
                    <span className='w-6 shrink-0 text-center font-semibold tabular-nums'>
                      {card?.cost ?? '–'}
                    </span>
                    <CardHover card={card}>
                      <button
                        type='button'
                        className='min-w-0 flex-1 text-start'
                        disabled={!card}
                        onClick={() => card && onOpen(card)}
                      >
                        <span className='block truncate text-sm font-medium'>
                          {card?.name ?? id}
                        </span>
                        <span className='block text-xs text-muted-foreground'>
                          {id}
                          {card && ` · ${typeLabel[card.type]}`}
                        </span>
                      </button>
                    </CardHover>
                    <Copies deck={deck} id={id} card={card} />
                  </li>
                ))}
              </ul>
            )}
          </section>
          <DeckStatsView deck={deck} byId={byId} />
        </>
      )}

      <div className='space-y-2'>
        <Label htmlFor='deck-note'>โน้ตเด็ค</Label>
        <Textarea
          id='deck-note'
          rows={4}
          placeholder='แผนการเล่น มัลลิแกน หรือแมตช์อัป'
          value={deck.note}
          onChange={(event) =>
            updateDeck(deck.id, { note: event.target.value })
          }
        />
      </div>
    </div>
  )
}

export function DeckBuilder() {
  const { deckId } = route.useParams()
  const deck = useCollection((state) =>
    state.decks.find((item) => item.id === deckId)
  )
  const updateDeck = useCollection((state) => state.updateDeck)
  const setCopies = useCollection((state) => state.setCopies)
  const deleteDeck = useCollection((state) => state.deleteDeck)
  const navigate = useNavigate()
  const cardData = useCards()
  const { cards, byId } = cardData
  const [selected, setSelected] = useState<Card | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const leaderId = deck?.leaderId ?? null
  const choices = useMemo(() => {
    if (!leaderId) return cards.filter((card) => card.type === 'Leader')
    const leader = byId.get(leaderId)
    return cards.filter(
      (card) => card.type !== 'Leader' && matchesLeader(card, leader)
    )
  }, [cards, byId, leaderId])

  if (!deck) {
    return (
      <>
        <PageHeader />
        <Main>
          <p className='py-12 text-center'>
            ไม่พบเด็คนี้ในเบราว์เซอร์เครื่องนี้{' '}
            <Link to='/decks' className='underline'>
              กลับไปหน้าเด็ค
            </Link>
          </p>
        </Main>
      </>
    )
  }

  const pick = (card: Card) => {
    if (card.type === 'Leader') {
      updateDeck(deck.id, { leaderId: card.id })
      return
    }
    const copies = deck.cards[card.id] ?? 0
    if (copies >= maxCopies(card)) {
      toast.info(`${card.name} ใส่ครบ ${copies} ใบแล้ว`)
      return
    }
    setCopies(deck.id, card.id, copies + 1)
  }

  const renderAction = (card: Card) =>
    card.type === 'Leader' ? (
      <Button
        size='sm'
        className='w-full'
        onClick={() => {
          updateDeck(deck.id, { leaderId: card.id })
          setSelected(null)
        }}
      >
        ใช้เป็นลีดเดอร์
      </Button>
    ) : (
      <Copies deck={deck} id={card.id} card={card} />
    )

  return (
    <>
      <PageHeader>
        <div className='flex items-center gap-1'>
          <p className='truncate font-semibold'>{deck.name}</p>
          <RenameDeck deck={deck} className='shrink-0' />
        </div>
      </PageHeader>
      <Main fluid className='space-y-4'>
        <div className='flex flex-wrap items-center gap-2'>
          <h1 className='me-auto text-xl font-bold tracking-tight'>
            {deck.leaderId ? 'คลิกการ์ดเพื่อใส่เด็ค' : 'เลือกลีดเดอร์ก่อน'}
          </h1>
          <ShareDeck deck={deck} byId={byId} />
          <DeckListDialog deck={deck} byId={byId} />
          <Button
            size='sm'
            variant='outline'
            onClick={() => setConfirmDelete(true)}
          >
            ลบเด็ค
          </Button>
        </div>
        <CardDataStatus {...cardData} />

        <Tabs
          defaultValue='cards'
          className='gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-8'
        >
          <TabsList className='w-full lg:hidden'>
            <TabsTrigger value='cards'>การ์ด</TabsTrigger>
            <TabsTrigger value='deck'>
              เด็ค {deckSize(deck)}/{DECK_SIZE}
            </TabsTrigger>
          </TabsList>
          {/* Both panels stay mounted so that wide screens show them together. */}
          <TabsContent
            forceMount
            value='cards'
            className='max-lg:data-[state=inactive]:hidden'
          >
            <CardBrowser
              // Start with fresh filters when switching between leaders and cards.
              key={deck.leaderId ? 'cards' : 'leaders'}
              cards={choices}
              onOpen={setSelected}
              onPick={pick}
              countOf={(card) => deck.cards[card.id] ?? 0}
              renderAction={renderAction}
            />
          </TabsContent>
          <TabsContent
            forceMount
            value='deck'
            className='max-lg:data-[state=inactive]:hidden'
          >
            <DeckPanel deck={deck} byId={byId} onOpen={setSelected} />
          </TabsContent>
        </Tabs>
      </Main>
      <CardSheet
        card={selected}
        onClose={() => setSelected(null)}
        action={
          selected && selected.id !== deck.leaderId && renderAction(selected)
        }
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title='ลบเด็คนี้?'
        desc={`"${deck.name}" จะหายไปและกู้คืนไม่ได้`}
        cancelBtnText='ยกเลิก'
        confirmText='ลบเด็ค'
        destructive
        handleConfirm={() => {
          void navigate({ to: '/decks' })
          deleteDeck(deck.id)
        }}
      />
    </>
  )
}
