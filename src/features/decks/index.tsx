import { type ReactNode, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getRouteApi,
  Link,
  type LinkProps,
  useNavigate,
} from '@tanstack/react-router'
import { Plus, Users } from 'lucide-react'
import { toast } from 'sonner'
import { type Deck, useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Main } from '@/components/layout/main'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { RenameDeck } from './components/rename-deck'
import { ShareWithEveryone } from './components/share-with-everyone'
import { checkDeck, DECK_SIZE, deckSize } from './data/rules'
import { addSharedDeck, SHARED_DECKS_KEY } from './shared-decks-api'
import { useSharedDecks } from './use-shared-decks'

const route = getRouteApi('/_authenticated/decks/')

function DeckItem({
  deck,
  link,
  addedBy,
  cardData,
  children,
}: {
  deck: Deck
  /** The page of the deck. */
  link: Pick<LinkProps, 'to' | 'params'>
  /** Missing for a private deck. */
  addedBy?: string
  cardData: ReturnType<typeof useCards>
  /** Buttons in the corner. */
  children?: ReactNode
}) {
  const leader = deck.leaderId ? cardData.byId.get(deck.leaderId) : undefined
  const valid = !checkDeck(deck, cardData.byId).some(
    (issue) => issue.level === 'error'
  )
  return (
    <li className='relative'>
      <Link
        {...link}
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
          <h2
            className={
              children
                ? 'truncate pe-18 font-semibold'
                : 'truncate font-semibold'
            }
          >
            {deck.name}
          </h2>
          <p className='text-sm text-muted-foreground'>
            {deckSize(deck)}/{DECK_SIZE} ใบ
            {!cardData.isLoading &&
              (valid ? ' · พร้อมเล่น' : ' · ยังไม่ครบกติกา')}
          </p>
          {addedBy !== undefined && (
            <p className='truncate text-sm text-muted-foreground'>
              เพิ่มโดย {addedBy || 'ไม่ทราบชื่อ'}
            </p>
          )}
          <p className='line-clamp-3 text-sm'>{deck.note}</p>
        </div>
      </Link>
      {children && (
        <div className='absolute end-1.5 top-1.5 flex'>{children}</div>
      )}
    </li>
  )
}

const grid = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'

export function Decks() {
  const { tab } = route.useSearch()
  const cardData = useCards()
  const decks = useCollection((state) => state.decks)
  const createDeck = useCollection((state) => state.createDeck)
  const shared = useSharedDecks()
  const [sharing, setSharing] = useState<Deck | null>(null)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const createShared = useMutation({
    mutationFn: async () => {
      const deckId = crypto.randomUUID()
      await addSharedDeck(deckId, {
        name: 'เด็คใหม่',
        leaderId: null,
        cards: {},
        note: '',
      })
      return deckId
    },
    onSuccess: (deckId) => {
      void queryClient.invalidateQueries({ queryKey: SHARED_DECKS_KEY })
      void navigate({ to: '/decks/everyone/$deckId', params: { deckId } })
    },
    onError: () => toast.error('สร้างเด็คไม่สำเร็จ ลองใหม่อีกครั้ง'),
  })

  const create = () => {
    if (tab !== 'private') createShared.mutate()
    else
      void navigate({
        to: '/decks/$deckId',
        params: { deckId: createDeck() },
      })
  }

  return (
    <>
      <PageHeader />
      <Main className='space-y-4'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h1 className='text-2xl font-bold tracking-tight'>เด็ค</h1>
          <Button disabled={createShared.isPending} onClick={create}>
            <Plus /> สร้างเด็ค
          </Button>
        </div>
        <CardDataStatus {...cardData} />
        <Tabs
          value={tab ?? 'everyone'}
          onValueChange={(value) =>
            void navigate({
              to: '/decks',
              search: value === 'private' ? { tab: 'private' } : {},
              replace: true,
            })
          }
          className='gap-4'
        >
          <TabsList>
            <TabsTrigger value='everyone' className='px-4'>
              เด็คทุกคน
            </TabsTrigger>
            <TabsTrigger value='private' className='px-4'>
              เด็คส่วนตัว
            </TabsTrigger>
          </TabsList>
          <TabsContent value='everyone' className='space-y-4'>
            <p className='text-sm text-muted-foreground'>
              สมาชิกทุกคนเห็นและแก้เด็คในแท็บนี้ได้
            </p>
            {shared.isLoading && (
              <p role='status' className='text-sm text-muted-foreground'>
                กำลังโหลดเด็ค
              </p>
            )}
            {shared.isError && (
              <div role='alert' className='flex items-center gap-3 text-sm'>
                โหลดเด็คไม่สำเร็จ
                <Button
                  size='sm'
                  variant='outline'
                  onClick={() => void shared.refetch()}
                >
                  ลองใหม่
                </Button>
              </div>
            )}
            {shared.data?.length === 0 && (
              <p className='py-12 text-center text-muted-foreground'>
                ยังไม่มีเด็คของทุกคน กดสร้างเด็คเพื่อเริ่ม
              </p>
            )}
            <ul className={grid}>
              {shared.data?.map((deck) => (
                <DeckItem
                  key={deck.id}
                  deck={deck}
                  link={{
                    to: '/decks/everyone/$deckId',
                    params: { deckId: deck.id },
                  }}
                  addedBy={deck.createdByName}
                  cardData={cardData}
                />
              ))}
            </ul>
          </TabsContent>
          <TabsContent value='private' className='space-y-4'>
            <p className='text-sm text-muted-foreground'>
              มีแค่คุณที่เห็นเด็คในแท็บนี้
            </p>
            {decks.length === 0 && (
              <p className='py-12 text-center text-muted-foreground'>
                ยังไม่มีเด็คส่วนตัว กดสร้างเด็ค แล้วเริ่มจากเลือกลีดเดอร์
              </p>
            )}
            <ul className={grid}>
              {decks.map((deck) => (
                <DeckItem
                  key={deck.id}
                  deck={deck}
                  link={{ to: '/decks/$deckId', params: { deckId: deck.id } }}
                  cardData={cardData}
                >
                  <Button
                    size='icon'
                    variant='ghost'
                    title='ย้ายไปเด็คทุกคน'
                    aria-label={`ย้าย ${deck.name} ไปเด็คทุกคน`}
                    onClick={() => setSharing(deck)}
                  >
                    <Users />
                  </Button>
                  <RenameDeck deck={deck} />
                </DeckItem>
              ))}
            </ul>
          </TabsContent>
        </Tabs>
      </Main>
      <ShareWithEveryone deck={sharing} onClose={() => setSharing(null)} />
    </>
  )
}
