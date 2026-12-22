import { useMemo, useState } from 'react'
import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { CircleCheck, CircleX, Minus, Plus, TriangleAlert } from 'lucide-react'
import { type Deck, useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { CardBrowser } from '@/features/cards/components/card-browser'
import { CardFace } from '@/features/cards/components/card-face'
import { CardSheet } from '@/features/cards/components/card-sheet'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { type Card, typeLabel } from '@/features/cards/data/card'
import { useCards } from '@/features/cards/data/use-cards'
import { CostCurve } from './components/cost-curve'
import { DeckListDialog } from './components/deck-list-dialog'
import {
  BAN_LIST,
  checkDeck,
  costCurve,
  DECK_SIZE,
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

function DeckCheck({ deck, byId }: { deck: Deck; byId: Map<string, Card> }) {
  const issues = checkDeck(deck, byId)
  return (
    <section className='space-y-2 text-sm'>
      <h2 className='font-medium'>ตรวจกติกา</h2>
      {!issues.some((issue) => issue.level === 'error') && (
        <p className='flex gap-2'>
          <CircleCheck className='mt-0.5 size-4 shrink-0 text-primary' />
          ผ่านทุกข้อที่เว็บตรวจได้
        </p>
      )}
      <ul className='space-y-1'>
        {issues.map((issue) => (
          <li key={issue.text} className='flex gap-2'>
            {issue.level === 'error' ? (
              <CircleX className='mt-0.5 size-4 shrink-0 text-destructive' />
            ) : (
              <TriangleAlert className='mt-0.5 size-4 shrink-0 text-muted-foreground' />
            )}
            {issue.text}
          </li>
        ))}
      </ul>
      <p className='text-xs text-muted-foreground'>
        ใช้{' '}
        <a
          className='underline'
          href={BAN_LIST.url}
          target='_blank'
          rel='noreferrer'
        >
          รายการแบน
        </a>{' '}
        ณ {BAN_LIST.effective} และยังไม่ตรวจบล็อกของฟอร์แมต Standard
      </p>
    </section>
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
  const rows = Object.keys(deck.cards)
    .map((id) => ({ id, card: byId.get(id) }))
    .sort(
      (a, b) =>
        (a.card?.cost ?? 99) - (b.card?.cost ?? 99) || a.id.localeCompare(b.id)
    )

  return (
    <div className='space-y-6'>
      <div className='flex items-center gap-4'>
        {leader ? (
          <button
            type='button'
            className='w-24 shrink-0'
            aria-label={`เปิดลีดเดอร์ ${leader.name}`}
            onClick={() => onOpen(leader)}
          >
            <CardFace card={leader} />
          </button>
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
          <CostCurve curve={costCurve(deck, byId)} />
          <ul className='divide-y'>
            {rows.map(({ id, card }) => (
              <li key={id} className='flex items-center gap-3 py-2'>
                <span className='w-6 shrink-0 text-center font-semibold tabular-nums'>
                  {card?.cost ?? '–'}
                </span>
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
                <Copies deck={deck} id={id} card={card} />
              </li>
            ))}
          </ul>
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
        <Input
          aria-label='ชื่อเด็ค'
          className='max-w-sm font-semibold'
          value={deck.name}
          onChange={(event) =>
            updateDeck(deck.id, { name: event.target.value })
          }
        />
      </PageHeader>
      <Main fluid className='space-y-4'>
        <div className='flex flex-wrap items-center gap-2'>
          <h1 className='me-auto text-xl font-bold tracking-tight'>
            {deck.leaderId ? 'เลือกการ์ดเข้าเด็ค' : 'เลือกลีดเดอร์ก่อน'}
          </h1>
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
          className='gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8'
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
