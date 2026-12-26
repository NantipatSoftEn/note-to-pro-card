import { type ReactNode } from 'react'
import { useNavigate } from '@tanstack/react-router'
import {
  ArrowDownUp,
  ChartColumn,
  Check,
  Share2,
  TriangleAlert,
} from 'lucide-react'
import { type Deck, useCollection } from '@/stores/collection-store'
import { cn } from '@/lib/utils'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CardFace } from '@/features/cards/components/card-face'
import { type Card } from '@/features/cards/data/card'
import { checkDeck, DECK_SIZE, deckSize } from '../data/rules'
import { useSharedDecks } from '../use-shared-decks'
import { DeckCheck } from './deck-check'
import { DeckListDialog } from './deck-list-dialog'
import { dangerPill, pill, raised } from './pill'
import { ShareDeck } from './share-deck'

type DeckToolbarProps = {
  /** The deck with its unsaved changes. */
  deck: Deck
  dirty: boolean
  /** Whether all members edit the deck. */
  shared: boolean
  isSaving: boolean
  byId: Map<string, Card>
  isLoading: boolean
  showStats: boolean
  onShowStats: (show: boolean) => void
  onChange: (change: Partial<Deck>) => void
  onClear: () => void
  onSave: () => void
  onSaveAsNew: () => void
  onShareWithEveryone?: () => void
  /** Missing when the user may not delete the deck. */
  onDelete?: () => void
}

/** Picks a deck of the same list, each with a small picture of its Leader. */
function DeckSwitch({
  deck,
  byId,
  shared,
}: Pick<DeckToolbarProps, 'deck' | 'byId' | 'shared'>) {
  const own = useCollection((state) => state.decks)
  const { data: everyones = [] } = useSharedDecks()
  const list: Deck[] = shared ? everyones : own
  // The list of shared decks loads apart from the open deck.
  const decks = list.some(({ id }) => id === deck.id) ? list : [deck, ...list]
  const navigate = useNavigate()
  return (
    <Select
      value={deck.id}
      onValueChange={(deckId) =>
        void navigate({
          to: shared ? '/decks/everyone/$deckId' : '/decks/$deckId',
          params: { deckId },
        })
      }
    >
      <SelectTrigger
        aria-label={shared ? 'เด็คทุกคน' : 'เด็คส่วนตัว'}
        className='h-9 w-44 border-border bg-background'
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {decks.map(({ id, name, leaderId }) => {
          const leader = leaderId ? byId.get(leaderId) : undefined
          return (
            <SelectItem key={id} value={id}>
              <span className='flex min-w-0 items-center gap-2'>
                {leader && (
                  <span className='h-[22px] w-4 shrink-0 overflow-hidden rounded-[4px]'>
                    <CardFace
                      card={leader}
                      className='h-full rounded-none border-0'
                    />
                  </span>
                )}
                <span className='truncate'>{name}</span>
              </span>
            </SelectItem>
          )
        })}
      </SelectContent>
    </Select>
  )
}

function RulesChip({
  deck,
  byId,
}: Pick<DeckToolbarProps, 'deck' | 'byId'>): ReactNode {
  const valid = !checkDeck(deck, byId).some((issue) => issue.level === 'error')
  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[13px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5',
          valid ? 'bg-(--deck-success)/15' : 'bg-destructive/10'
        )}
      >
        {valid ? <Check /> : <TriangleAlert />}
        {valid ? 'พร้อมเล่น' : 'ยังไม่ครบกติกา'}
      </PopoverTrigger>
      <PopoverContent className='w-80'>
        <DeckCheck deck={deck} byId={byId} />
      </PopoverContent>
    </Popover>
  )
}

export function DeckToolbar({
  deck,
  dirty,
  shared,
  isSaving,
  byId,
  isLoading,
  showStats,
  onShowStats,
  onChange,
  onClear,
  onSave,
  onSaveAsNew,
  onShareWithEveryone,
  onDelete,
}: DeckToolbarProps) {
  const size = deckSize(deck)
  const empty = size === 0 && !deck.leaderId
  const small = 'gap-1 px-2.5 py-1 text-xs [&_svg]:size-3.5'
  return (
    <div className='flex flex-wrap items-center gap-2 border-b p-3 pb-4'>
      <DeckSwitch deck={deck} byId={byId} shared={shared} />
      <input
        aria-label='ชื่อเด็ค'
        placeholder='เด็คไม่มีชื่อ'
        className='h-9 min-w-32 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary'
        value={deck.name}
        onChange={(event) => onChange({ name: event.target.value })}
      />
      <span
        className={cn(
          'px-2 py-1 text-sm font-bold tabular-nums',
          size === DECK_SIZE
            ? 'text-(--deck-success)'
            : size > DECK_SIZE
              ? 'text-destructive'
              : 'text-muted-foreground'
        )}
      >
        {size}/{DECK_SIZE}
      </span>
      {!isLoading && <RulesChip deck={deck} byId={byId} />}
      <button
        type='button'
        aria-pressed={showStats}
        className={pill(showStats, small)}
        onClick={() => onShowStats(!showStats)}
      >
        <ChartColumn /> สถิติ
      </button>
      <DeckListDialog deck={deck} byId={byId} onApply={onChange}>
        <button type='button' className={pill(false, small)}>
          <ArrowDownUp /> นำเข้า / ส่งออก
        </button>
      </DeckListDialog>
      <ShareDeck
        deck={deck}
        byId={byId}
        onShareWithEveryone={onShareWithEveryone}
      >
        <button
          type='button'
          disabled={empty}
          className={pill(
            false,
            cn(small, 'border-primary/60 text-primary hover:bg-primary/10')
          )}
        >
          <Share2 /> แชร์
        </button>
      </ShareDeck>
      <button
        type='button'
        className={dangerPill}
        disabled={empty}
        onClick={onClear}
      >
        ล้างทั้งหมด
      </button>
      <button
        type='button'
        className={raised(true)}
        disabled={!dirty || isSaving}
        title={dirty ? undefined : 'ไม่มีการเปลี่ยนแปลงให้บันทึก'}
        onClick={onSave}
      >
        อัปเดตเด็ค
      </button>
      <button type='button' className={raised()} onClick={onSaveAsNew}>
        {shared ? 'บันทึกเป็นเด็คส่วนตัว' : 'บันทึกเป็นเด็คใหม่'}
      </button>
      {onDelete && (
        <button
          type='button'
          className={cn(dangerPill, 'h-9 px-4 text-sm font-medium')}
          onClick={onDelete}
        >
          ลบ
        </button>
      )}
    </div>
  )
}
