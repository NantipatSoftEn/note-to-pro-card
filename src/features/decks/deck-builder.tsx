import { useMemo, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getRouteApi,
  Link,
  Navigate,
  useBlocker,
  useNavigate,
} from '@tanstack/react-router'
import { ReactFlowProvider } from '@xyflow/react'
import {
  ChevronLeft,
  Layers,
  Minus,
  Plus,
  Share2,
  ShipWheel,
  Swords,
  Workflow,
} from 'lucide-react'
import { toast } from 'sonner'
import { type Deck, useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { useSession } from '@/features/account/session'
import { CardSheet } from '@/features/cards/components/card-sheet'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { type Card } from '@/features/cards/data/card'
import { useCards } from '@/features/cards/data/use-cards'
import { BoardTray } from './components/board-tray'
import { CardPool } from './components/card-pool'
import { ComboPanel } from './components/combo-panel'
import { DeckOverview, type Highlight } from './components/deck-overview'
import { DeckPiles } from './components/deck-piles'
import { DeckToolbar } from './components/deck-toolbar'
import { MatchupPanel } from './components/matchup-panel'
import { pill } from './components/pill'
import { ShareDeck } from './components/share-deck'
import { ShareWithEveryone } from './components/share-with-everyone'
import { type Combo } from './data/combos'
import { type Matchup } from './data/matchups'
import {
  deckRows,
  deckSize,
  deckStats,
  matchesLeader,
  maxCopies,
  sameDeck,
} from './data/rules'
import { useComboEditor } from './lib/use-combo-editor'
import {
  DeckChangedError,
  type DeckContent,
  DeckGoneError,
  deleteSharedDeck,
  fetchSharedDeck,
  saveSharedDeck,
  type SharedDeck,
  SHARED_DECKS_KEY,
  sharedDeckKey,
} from './shared-decks-api'
import { useAllDecks, useSharedDecks } from './use-shared-decks'

const route = getRouteApi('/_authenticated/decks/$deckId')

function Copies({
  copies,
  card,
  onChange,
}: {
  copies: number
  card: Card
  onChange: (copies: number) => void
}) {
  return (
    <div className='flex shrink-0 items-center gap-1'>
      <Button
        size='icon'
        variant='outline'
        className='size-8'
        aria-label={`ลด ${card.name}`}
        disabled={copies === 0}
        onClick={() => onChange(copies - 1)}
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
        aria-label={`เพิ่ม ${card.name}`}
        disabled={copies >= maxCopies(card)}
        onClick={() => onChange(copies + 1)}
      >
        <Plus />
      </Button>
    </div>
  )
}

export function DeckBuilder() {
  const { deckId } = route.useParams()
  const { combo } = route.useSearch()
  const deck = useCollection((state) =>
    state.decks.find((item) => item.id === deckId)
  )
  const { data: shared } = useSharedDecks()
  if (!deck) {
    // An old address of a deck that has moved to the shared list.
    if (shared?.some(({ id }) => id === deckId))
      return (
        <Navigate
          to='/decks/everyone/$deckId'
          params={{ deckId }}
          search={{ combo }}
          replace
        />
      )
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
  // A new key drops the unsaved changes of the deck that was open before.
  return <DeckEditor key={deck.id} saved={deck} openCombo={combo} />
}

type EditorProps = {
  saved: Deck
  /** The same deck, when all members edit it. */
  shared?: SharedDeck
  /** The id of the board to start with, of the deck or of a matchup. */
  openCombo?: string
}

export function DeckEditor(props: EditorProps) {
  return (
    // Around both panels, because the left one also places cards on the board.
    <ReactFlowProvider>
      <Editor {...props} />
    </ReactFlowProvider>
  )
}

/** Edits a copy of the deck. The saved deck changes only on a save. */
function Editor({
  saved: latest,
  shared: latestShared,
  openCombo,
}: EditorProps) {
  const updateDeck = useCollection((state) => state.updateDeck)
  const createDeck = useCollection((state) => state.createDeck)
  const deleteDeck = useCollection((state) => state.deleteDeck)
  const decks = useAllDecks()
  const { userId, isOwner } = useSession()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const cardData = useCards()
  const { cards, byId } = cardData
  const [changes, setChanges] = useState<Partial<Deck>>({})
  // The version of a shared deck that the changes started from.
  const [shared, setShared] = useState(latestShared)
  const saved = shared ?? latest
  const [selected, setSelected] = useState<Card | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [conflict, setConflict] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [showStats, setShowStats] = useState(true)
  const [highlight, setHighlight] = useState<Highlight | null>(null)
  const [start] = useState(() => {
    const has = (combos: Combo[] = []) =>
      combos.some(({ id }) => id === openCombo)
    const matchup = latest.matchups?.find(({ combos }) => has(combos))
    const view = matchup
      ? ('matchups' as const)
      : has(latest.combos)
        ? ('combos' as const)
        : ('cards' as const)
    return { view, matchupId: matchup?.id ?? null }
  })
  const [panel, setPanel] = useState(start.view === 'cards' ? 'cards' : 'deck')
  const [view, setView] = useState<'cards' | 'combos' | 'matchups'>(start.view)
  const [comboId, setComboId] = useState<string | null>(openCombo ?? null)
  const [matchupId, setMatchupId] = useState(start.matchupId)

  const deck = useMemo(() => ({ ...saved, ...changes }), [saved, changes])
  const dirty = !sameDeck(deck, saved)
  // Another member's save shows at once, but not in the middle of an edit.
  if (
    shared &&
    latestShared &&
    latestShared.version > shared.version &&
    !dirty
  ) {
    setShared(latestShared)
    setChanges({})
  }
  const change = (part: Partial<Deck>) =>
    setChanges((current) => ({ ...current, ...part }))
  const setCopies = (id: string, copies: number) =>
    setChanges((current) => {
      const next = { ...(current.cards ?? saved.cards), [id]: copies }
      if (copies <= 0) delete next[id]
      return { ...current, cards: next }
    })

  const matchups = deck.matchups ?? []
  /** The open matchup, whose boards are edited instead of the deck's own. */
  const matchup =
    view === 'matchups'
      ? (matchups.find(({ id }) => id === matchupId) ?? matchups[0])
      : undefined
  const otherDecks = decks.filter(({ id }) => id !== saved.id)
  /** The deck of the open opponent, unless none is linked or it is deleted. */
  const foeDeck = otherDecks.find(({ id }) => id === matchup?.deckId)
  const changeMatchups = (part: (matchups: Matchup[]) => Matchup[]) =>
    setChanges((current) => ({
      ...current,
      matchups: part(current.matchups ?? saved.matchups ?? []),
    }))
  const changeCombos = (part: (combos: Combo[]) => Combo[]) => {
    if (matchup)
      changeMatchups((all) =>
        all.map((item) =>
          item.id === matchup.id ? { ...item, combos: part(item.combos) } : item
        )
      )
    else
      setChanges((current) => ({
        ...current,
        combos: part(current.combos ?? saved.combos ?? []),
      }))
  }
  const boards = matchup?.combos ?? deck.combos ?? []
  const comboEditor = useComboEditor(boards, comboId, setComboId, changeCombos)

  // Leaving on purpose, after a save or a delete, needs no question.
  const leaving = useRef(false)
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) =>
      dirty && !leaving.current && current.pathname !== next.pathname,
    enableBeforeUnload: () => dirty && !leaving.current,
    withResolver: true,
  })

  const leader = deck.leaderId ? byId.get(deck.leaderId) : undefined
  const choices = useMemo(() => {
    if (!deck.leaderId) return cards.filter((card) => card.type === 'Leader')
    return cards.filter(
      (card) => card.type !== 'Leader' && matchesLeader(card, leader)
    )
  }, [cards, deck.leaderId, leader])
  const rows = useMemo(() => deckRows(deck, byId), [deck, byId])
  const knownRows = rows.flatMap(({ card, copies }) =>
    card ? [{ card, copies }] : []
  )

  const pick = (card: Card) => {
    if (card.type === 'Leader') {
      change({ leaderId: card.id })
      return
    }
    const copies = deck.cards[card.id] ?? 0
    if (copies >= maxCopies(card)) {
      toast.info(`${card.name} ใส่ครบ ${copies} ใบแล้ว`)
      return
    }
    setCopies(card.id, copies + 1)
  }

  /** The editable part of the deck. An emptied name keeps the saved one. */
  const content = (): DeckContent => ({
    name: deck.name.trim() || saved.name,
    leaderId: deck.leaderId,
    cards: deck.cards,
    note: deck.note,
    combos: deck.combos,
    matchups: deck.matchups,
  })

  /** Shows what the server has now, and gives it to the other pages. */
  const adopt = (next: SharedDeck) => {
    setShared(next)
    queryClient.setQueryData(sharedDeckKey(next.id), next)
    void queryClient.invalidateQueries({ queryKey: SHARED_DECKS_KEY })
  }

  const saveShared = useMutation({
    mutationFn: async ({ base }: { base: SharedDeck; sent: Partial<Deck> }) => {
      // An older read that is still on its way must not replace the answer.
      await queryClient.cancelQueries({ queryKey: sharedDeckKey(base.id) })
      return saveSharedDeck(base, content())
    },
    onSuccess: (next, { sent }) => {
      adopt(next)
      // Keep what was changed during the save.
      setChanges((current) => (current === sent ? {} : current))
      toast.success('บันทึกเด็คแล้ว ทุกคนเห็นฉบับนี้')
    },
    onError: (error) => {
      if (error instanceof DeckChangedError) setConflict(true)
      else toast.error('บันทึกเด็คไม่สำเร็จ ลองใหม่อีกครั้ง')
    },
  })

  const loadLatest = useMutation({
    mutationFn: () => fetchSharedDeck(saved.id),
    onSuccess: (next) => {
      adopt(next)
      setChanges({})
      setConflict(false)
    },
    onError: (error) => {
      setConflict(false)
      toast.error(
        error instanceof DeckGoneError
          ? 'เด็คนี้ถูกลบไปแล้ว กด "บันทึกเป็นเด็คส่วนตัว" เพื่อเก็บไว้เอง'
          : 'โหลดเด็คไม่สำเร็จ ลองใหม่อีกครั้ง'
      )
    },
  })

  const removeShared = useMutation({
    mutationFn: () => deleteSharedDeck(saved.id),
    onSuccess: () => {
      leaving.current = true
      setConfirmDelete(false)
      void queryClient.invalidateQueries({ queryKey: SHARED_DECKS_KEY })
      void navigate({ to: '/decks' })
    },
    onError: () => toast.error('ลบเด็คไม่สำเร็จ ลองใหม่อีกครั้ง'),
  })

  const save = () => {
    if (shared) {
      if (!saveShared.isPending)
        saveShared.mutate({ base: shared, sent: changes })
      return
    }
    updateDeck(saved.id, content())
    setChanges({})
    toast.success('บันทึกเด็คแล้ว')
  }

  const saveAsNew = () => {
    const { name, ...rest } = content()
    const deckId = createDeck({
      ...rest,
      name: name === saved.name ? `${name} (สำเนา)` : name,
    })
    leaving.current = true
    toast.success(
      shared ? 'บันทึกเป็นเด็คส่วนตัวแล้ว' : 'บันทึกเป็นเด็คใหม่แล้ว'
    )
    void navigate({ to: '/decks/$deckId', params: { deckId } })
  }

  const clear = () => {
    const { leaderId, cards } = deck
    change({ leaderId: null, cards: {} })
    setHighlight(null)
    toast('ล้างการ์ดในเด็คแล้ว', {
      action: { label: 'เลิกทำ', onClick: () => change({ leaderId, cards }) },
    })
  }

  /** Places something from the tray, once there is a board for it. */
  const onBoard = (place: () => void) => {
    if (!comboEditor.combo || (view === 'matchups' && !matchup)) {
      toast.info(
        view === 'matchups' && !matchup
          ? 'เพิ่มเด็คคู่แข่งก่อน'
          : 'กด "คอมโบใหม่" เพื่อสร้างบอร์ดก่อน'
      )
      return
    }
    place()
    setPanel('deck')
  }
  const tray = (className: string) => (
    <BoardTray
      leader={leader}
      rows={rows}
      foe={
        matchup && {
          leader: byId.get(
            foeDeck ? (foeDeck.leaderId ?? '') : matchup.leaderId
          ),
          rows: foeDeck && deckRows(foeDeck, byId),
          cards,
        }
      }
      onPlace={(cardId, foe) =>
        onBoard(() => comboEditor.placeCard(cardId, foe))
      }
      onPlaceDon={() => onBoard(comboEditor.placeDon)}
      className={className}
    />
  )
  const comboPanel = (
    title: string,
    empty: { title: string; text: string }
  ) => (
    <ComboPanel
      title={title}
      combos={boards}
      editor={comboEditor}
      byId={byId}
      inDeck={(cardId, foe) => {
        const from = foe ? foeDeck : deck
        // Any card can be the opponent's when its deck is not known.
        return !from || cardId === from.leaderId || cardId in from.cards
      }}
      tray={tray}
      empty={empty}
      dirty={dirty}
      onSave={save}
      onOpenId={setComboId}
      onChange={changeCombos}
      onOpen={setSelected}
    />
  )

  return (
    <>
      <PageHeader>
        <Link
          to='/decks'
          search={shared ? {} : { tab: 'private' }}
          className='inline-flex items-center gap-1 text-sm font-medium hover:underline'
        >
          <ChevronLeft className='size-4' />{' '}
          {shared ? 'เด็คทุกคน' : 'เด็คส่วนตัว'}
        </Link>
        {shared && (
          <p className='truncate text-sm text-muted-foreground'>
            เพิ่มโดย {shared.createdByName || 'ไม่ทราบชื่อ'}
          </p>
        )}
      </PageHeader>
      <Main
        fluid
        className='min-h-[calc(100svh-4rem)] bg-muted text-foreground dark:bg-background'
      >
        <h1 className='sr-only'>จัดเด็ค {saved.name}</h1>
        <div className='@container/builder mx-auto max-w-[1500px] space-y-3'>
          <CardDataStatus {...cardData} />
          <Tabs
            value={panel}
            onValueChange={setPanel}
            className='gap-4 @4xl/builder:flex-row'
          >
            <TabsList className='h-11 w-full rounded-full border bg-card p-1 @4xl/builder:hidden'>
              {[
                ['cards', 'การ์ด'],
                ['deck', `เด็ค · ${deckSize(deck)}`],
              ].map(([value, text]) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className='h-full rounded-full text-muted-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground'
                >
                  {text}
                </TabsTrigger>
              ))}
            </TabsList>
            {/* Both panels stay mounted so that wide screens show them together. */}
            <TabsContent
              forceMount
              value='cards'
              className='@container relative @max-4xl/builder:data-[state=inactive]:hidden @4xl/builder:min-h-[min(82vh,960px)] @4xl/builder:w-[34%] @4xl/builder:flex-none'
            >
              {view !== 'cards' ? (
                <div className='flex flex-col rounded-2xl border bg-card @4xl/builder:absolute @4xl/builder:inset-0'>
                  <p className='border-b p-3 text-sm font-semibold'>
                    {matchup ? 'การ์ดสำหรับบอร์ด' : 'การ์ดในเด็คนี้'}
                    <span className='block text-xs font-normal text-muted-foreground'>
                      ลากไปวางบนบอร์ด หรือกดเพื่อวาง
                    </span>
                  </p>
                  <div className='min-h-0 flex-1 overflow-y-auto'>
                    {tray('grid grid-cols-3 gap-2 p-3 @sm:grid-cols-4')}
                  </div>
                </div>
              ) : (
                <CardPool
                  // Start with fresh filters when switching between leaders and cards.
                  key={deck.leaderId ? 'cards' : 'leaders'}
                  cards={choices}
                  leaderId={deck.leaderId}
                  leader={leader}
                  countOf={(card) => deck.cards[card.id] ?? 0}
                  onPick={pick}
                  onOpen={setSelected}
                />
              )}
            </TabsContent>
            <TabsContent
              forceMount
              value='deck'
              className='@container min-w-0 @max-4xl/builder:data-[state=inactive]:hidden'
            >
              <div className='relative isolate flex h-full flex-col rounded-2xl border bg-card'>
                <div
                  aria-hidden
                  className='pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-2xl'
                >
                  <ShipWheel
                    strokeWidth={1.25}
                    className='absolute -end-16 -bottom-16 size-80 opacity-[0.07]'
                  />
                </div>
                <DeckToolbar
                  deck={deck}
                  dirty={dirty}
                  shared={shared !== undefined}
                  isSaving={saveShared.isPending}
                  byId={byId}
                  isLoading={cardData.isLoading}
                  showStats={showStats && view === 'cards'}
                  onShowStats={(show) => {
                    setShowStats(show)
                    // The numbers are above the cards, not above a board.
                    setView('cards')
                    // Without the numbers there is no way to undo a highlight.
                    setHighlight(null)
                  }}
                  onChange={change}
                  onClear={clear}
                  onSave={save}
                  onSaveAsNew={saveAsNew}
                  onShareWithEveryone={
                    shared ? undefined : () => setSharing(true)
                  }
                  onDelete={
                    !shared || isOwner || shared.createdBy === userId
                      ? () => setConfirmDelete(true)
                      : undefined
                  }
                />
                <div
                  role='group'
                  aria-label='มุมมองของเด็ค'
                  className='flex flex-wrap gap-2 border-b p-3'
                >
                  <button
                    type='button'
                    aria-pressed={view === 'cards'}
                    className={pill(view === 'cards')}
                    onClick={() => setView('cards')}
                  >
                    <Layers /> การ์ดในเด็ค
                  </button>
                  <button
                    type='button'
                    aria-pressed={view === 'combos'}
                    className={pill(view === 'combos')}
                    onClick={() => setView('combos')}
                  >
                    <Workflow /> คอมโบ
                    {deck.combos?.length ? ` · ${deck.combos.length}` : ''}
                  </button>
                  <button
                    type='button'
                    aria-pressed={view === 'matchups'}
                    className={pill(view === 'matchups')}
                    onClick={() => setView('matchups')}
                  >
                    <Swords /> เจอเด็คอื่น
                    {matchups.length ? ` · ${matchups.length}` : ''}
                  </button>
                </div>
                {view === 'combos' ? (
                  comboPanel(deck.name, {
                    title: 'เด็คนี้ยังไม่มีคอมโบ',
                    text: 'สร้างบอร์ด แล้วลากการ์ดในเด็คมาวางและโยงเส้น เพื่อดูว่าการ์ดแต่ละใบทำงานร่วมกันอย่างไร',
                  })
                ) : view === 'matchups' ? (
                  <MatchupPanel
                    deck={deck}
                    matchups={matchups}
                    matchup={matchup}
                    decks={otherDecks}
                    byId={byId}
                    onOpenId={setMatchupId}
                    onChange={changeMatchups}
                  >
                    {comboPanel(`${deck.name} เจอ ${matchup?.name}`, {
                      title: 'ยังไม่มีบอร์ดสำหรับเจอเด็คนี้',
                      text: 'สร้างบอร์ด แล้ววางการ์ดของทั้งสองฝั่ง เพื่อดูว่าใบไหนของเราใช้แก้ใบไหนของเขา',
                    })}
                  </MatchupPanel>
                ) : (
                  <>
                    {showStats && (
                      <DeckOverview
                        rows={knownRows}
                        averageCost={deckStats(deck, byId).averageCost}
                        active={highlight}
                        onSelect={setHighlight}
                      />
                    )}
                    <div className='flex-1 p-3 pe-6 pb-6'>
                      <DeckPiles
                        rows={rows}
                        leader={leader}
                        leaderId={deck.leaderId}
                        highlight={highlight}
                        onOpen={setSelected}
                        onCopies={setCopies}
                        onRemoveLeader={() => change({ leaderId: null })}
                      >
                        {rows.length > 0 && (
                          <ShareDeck
                            deck={deck}
                            byId={byId}
                            onShareWithEveryone={
                              shared ? undefined : () => setSharing(true)
                            }
                          >
                            <button
                              type='button'
                              className='flex aspect-[5/7] w-full flex-col items-center justify-center gap-2 rounded-md border border-primary bg-primary/10 text-xs font-semibold text-primary transition-colors outline-none hover:bg-primary/20 focus-visible:ring-2 focus-visible:ring-ring'
                            >
                              <Share2 className='size-5' /> แชร์
                            </button>
                          </ShareDeck>
                        )}
                      </DeckPiles>
                    </div>
                    <div className='space-y-2 border-t p-3'>
                      <Label
                        htmlFor='deck-note'
                        className='text-[13px] font-bold text-muted-foreground'
                      >
                        โน้ตเด็ค
                      </Label>
                      <Textarea
                        id='deck-note'
                        rows={3}
                        className='bg-background'
                        placeholder='แผนการเล่น มัลลิแกน หรือแมตช์อัป'
                        value={deck.note}
                        onChange={(event) =>
                          change({ note: event.target.value })
                        }
                      />
                    </div>
                  </>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </Main>
      <CardSheet
        card={selected}
        onClose={() => setSelected(null)}
        action={
          selected &&
          selected.id !== deck.leaderId &&
          (selected.type === 'Leader' ? (
            <Button
              size='sm'
              className='w-full'
              onClick={() => {
                change({ leaderId: selected.id })
                setSelected(null)
              }}
            >
              ใช้เป็นลีดเดอร์
            </Button>
          ) : (
            <Copies
              card={selected}
              copies={deck.cards[selected.id] ?? 0}
              onChange={(copies) => setCopies(selected.id, copies)}
            />
          ))
        }
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title='ลบเด็คนี้?'
        desc={`"${saved.name}" จะหายไป${shared ? 'จากรายการของสมาชิกทุกคน' : ''}และกู้คืนไม่ได้`}
        isLoading={removeShared.isPending}
        cancelBtnText='ยกเลิก'
        confirmText='ลบเด็ค'
        destructive
        handleConfirm={() => {
          if (shared) {
            removeShared.mutate()
            return
          }
          leaving.current = true
          void navigate({ to: '/decks', search: { tab: 'private' } })
          deleteDeck(saved.id)
        }}
      />
      <ShareWithEveryone
        deck={sharing ? { ...saved, ...content() } : null}
        onClose={() => setSharing(false)}
        onShared={() => {
          leaving.current = true
        }}
      />
      <ConfirmDialog
        open={conflict}
        onOpenChange={setConflict}
        title='มีคนแก้หรือลบเด็คนี้ไปแล้ว'
        desc='ยังไม่ได้บันทึกการแก้ไขของคุณ เพื่อไม่ให้ทับของคนอื่น ถ้าอยากเก็บไว้ให้กลับไปกด "บันทึกเป็นเด็คส่วนตัว" การโหลดฉบับล่าสุดจะทิ้งการแก้ไขของคุณ'
        cancelBtnText='กลับไปที่ของฉัน'
        confirmText='โหลดฉบับล่าสุด'
        isLoading={loadLatest.isPending}
        handleConfirm={() => loadLatest.mutate()}
      />
      <ConfirmDialog
        open={blocker.status === 'blocked'}
        onOpenChange={(open) => {
          if (!open) blocker.reset?.()
        }}
        title='ยังไม่ได้บันทึกเด็ค'
        desc='ถ้าออกจากหน้านี้ การแก้ไขล่าสุดจะหายไป'
        cancelBtnText='อยู่ต่อ'
        confirmText='ออกโดยไม่บันทึก'
        destructive
        handleConfirm={() => blocker.proceed?.()}
      />
    </>
  )
}
