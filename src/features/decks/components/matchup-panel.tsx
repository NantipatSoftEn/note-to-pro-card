import { type ReactNode, useId, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ChevronDown, Copy, Link2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { type Deck } from '@/stores/collection-store'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { CardFace } from '@/features/cards/components/card-face'
import { type Card } from '@/features/cards/data/card'
import {
  MATCHUP_FIELDS,
  MATCHUP_TURNS,
  type Matchup,
  newMatchup,
} from '../data/matchups'
import { DECK_SIZE, deckSize } from '../data/rules'
import { matchupPrompt } from '../lib/matchup-prompt'
import { dangerPill, pill } from './pill'

function LeaderThumb({ card }: { card: Card | undefined }) {
  if (!card) return null
  return (
    <span className='h-7 w-5 shrink-0 overflow-hidden rounded-[4px]'>
      <CardFace card={card} className='h-full rounded-none border-0' />
    </span>
  )
}

/** Chooses a private or shared deck to stand for the opponent. */
function PickDeck({
  decks,
  byId,
  description,
  onPick,
  children,
}: {
  decks: Deck[]
  byId: Map<string, Card>
  description: string
  onPick: (deck: Deck) => void
  /** The button that opens the dialog. */
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className='flex max-h-[85svh] flex-col sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>เจอเด็คไหน</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {decks.length > 0 ? (
          <ul
            aria-label='เด็คทั้งหมด'
            className='grid min-h-0 gap-2 overflow-y-auto p-1 sm:grid-cols-2'
          >
            {decks.map((deck) => {
              const leader = byId.get(deck.leaderId ?? '')
              return (
                <li key={deck.id}>
                  <button
                    type='button'
                    className='flex w-full items-center gap-3 rounded-lg border p-2 text-start outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-ring'
                    onClick={() => {
                      onPick(deck)
                      setOpen(false)
                    }}
                  >
                    <span className='block w-14 shrink-0'>
                      {leader ? (
                        <CardFace card={leader} className='aspect-[5/7]' />
                      ) : (
                        <span className='grid aspect-[5/7] place-items-center rounded-lg border border-dashed text-center text-[10px] text-muted-foreground'>
                          ยังไม่มีลีดเดอร์
                        </span>
                      )}
                    </span>
                    <span className='min-w-0'>
                      <span className='line-clamp-2 text-sm font-semibold'>
                        {deck.name}
                      </span>
                      <span className='text-xs text-muted-foreground'>
                        {deckSize(deck)}/{DECK_SIZE} ใบ
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className='py-6 text-center text-sm text-muted-foreground'>
            ยังไม่มีเด็คอื่นในเว็บ
          </p>
        )}
        <p className='text-sm text-muted-foreground'>
          ไม่มีเด็คที่เจอ?{' '}
          <Link
            to='/decks'
            className='font-medium text-foreground underline'
            // Leaving can ask about unsaved changes, in a dialog of its own.
            onClick={() => setOpen(false)}
          >
            ไปสร้างที่หน้าเด็ค
          </Link>
        </p>
      </DialogContent>
    </Dialog>
  )
}

/** The opposing decks: one tab for each, and the plan against the open one. */
export function MatchupPanel({
  deck,
  matchups,
  matchup,
  decks,
  byId,
  onOpenId,
  onChange,
  children,
}: {
  /** The user's deck, with its unsaved changes. */
  deck: Deck
  matchups: Matchup[]
  /** The open one. */
  matchup: Matchup | undefined
  /** The other private and shared decks, to choose opponents from. */
  decks: Deck[]
  byId: Map<string, Card>
  onOpenId: (id: string) => void
  onChange: (change: (matchups: Matchup[]) => Matchup[]) => void
  /** The boards of the open matchup. */
  children: ReactNode
}) {
  const fieldId = useId()
  const [showPlan, setShowPlan] = useState(true)

  const deckOf = ({ deckId }: Matchup) => decks.find(({ id }) => id === deckId)

  const leaderOf = (item: Matchup) => {
    const deck = deckOf(item)
    return byId.get(deck ? (deck.leaderId ?? '') : item.leaderId)
  }

  const add = (deck: Deck) => {
    const names = new Set(matchups.map(({ name }) => name))
    let name = deck.name
    for (let number = 2; names.has(name); number++)
      name = `${deck.name} ${number}`
    const added = newMatchup(name, deck.leaderId ?? '', deck.id)
    onChange((all) => [...all, added])
    onOpenId(added.id)
  }

  if (!matchup)
    return (
      <div className='flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center'>
        <p className='font-semibold'>ยังไม่มีเด็คคู่แข่ง</p>
        <p className='max-w-sm text-sm text-muted-foreground'>
          เลือกเด็คที่เจอบ่อยจากเด็คทุกคนหรือเด็คส่วนตัว
          แล้วจดวิธีสู้และจัดคอมโบแยกไว้ทีละเด็ค
        </p>
        <PickDeck
          decks={decks}
          byId={byId}
          description='เลือกจากเด็คทุกคนหรือเด็คส่วนตัว แล้วแก้ชื่อที่ใช้ในหน้านี้ทีหลังได้'
          onPick={add}
        >
          <button type='button' className={pill(true)}>
            <Plus /> เพิ่มเด็คคู่แข่ง
          </button>
        </PickDeck>
      </div>
    )

  const linked = deckOf(matchup)

  const update = (part: Partial<Matchup>) =>
    onChange((all) =>
      all.map((item) => (item.id === matchup.id ? { ...item, ...part } : item))
    )

  const copyPrompt = async () => {
    if (!linked) {
      toast.info('ผูกเด็คของคู่แข่งก่อน แล้วจึงคัดลอก prompt ได้')
      return
    }
    if (!deckSize(deck) || !deckSize(linked)) {
      toast.info(
        `ใส่การ์ดใน ${deckSize(deck) ? linked.name : deck.name} ก่อน แล้วจึงคัดลอก prompt ได้`
      )
      return
    }
    try {
      await navigator.clipboard.writeText(
        matchupPrompt(deck, linked, matchup, byId)
      )
      toast.success('คัดลอก prompt แล้ว นำไปวางใน AI ได้เลย')
    } catch {
      toast.error('คัดลอก prompt ไม่สำเร็จ')
    }
  }

  const remove = () => {
    const index = matchups.indexOf(matchup)
    onChange((all) => all.filter(({ id }) => id !== matchup.id))
    toast(`ลบ ${matchup.name} แล้ว`, {
      action: {
        label: 'เลิกทำ',
        onClick: () => {
          onChange((all) => [
            ...all.slice(0, index),
            matchup,
            ...all.slice(index),
          ])
          onOpenId(matchup.id)
        },
      },
    })
  }

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div
        role='group'
        aria-label='เด็คคู่แข่ง'
        className='flex flex-wrap items-center gap-2 border-b p-3'
      >
        {matchups.map((item) => (
          <button
            key={item.id}
            type='button'
            aria-pressed={item.id === matchup.id}
            className={pill(item.id === matchup.id, 'max-w-56 py-1')}
            onClick={() => onOpenId(item.id)}
          >
            <LeaderThumb card={leaderOf(item)} />
            <span className='truncate'>{item.name || 'ไม่มีชื่อ'}</span>
          </button>
        ))}
        <PickDeck
          decks={decks}
          byId={byId}
          description='เลือกจากเด็คทุกคนหรือเด็คส่วนตัว แล้วแก้ชื่อที่ใช้ในหน้านี้ทีหลังได้'
          onPick={add}
        >
          <button type='button' className={pill()}>
            <Plus /> เพิ่มเด็คคู่แข่ง
          </button>
        </PickDeck>
      </div>
      <div className='space-y-3 border-b p-3'>
        <div className='flex flex-wrap items-center gap-2'>
          <input
            aria-label='ชื่อเด็คคู่แข่ง'
            placeholder='ชื่อเด็คคู่แข่ง'
            className='h-9 min-w-32 flex-1 rounded-lg border border-input bg-background px-3 text-sm font-semibold outline-none focus:border-primary'
            value={matchup.name}
            onChange={(event) => update({ name: event.target.value })}
          />
          <div role='group' aria-label='ลำดับการเล่น' className='flex gap-2'>
            {MATCHUP_TURNS.map(([value, text]) => (
              <button
                key={value}
                type='button'
                aria-pressed={matchup.turn === value}
                className={pill(matchup.turn === value)}
                onClick={() =>
                  update({ turn: matchup.turn === value ? null : value })
                }
              >
                {text}
              </button>
            ))}
          </div>
          <PickDeck
            decks={decks}
            byId={byId}
            description='เลือกเด็คที่จะผูกกับคู่แข่งนี้ แผนและบอร์ดยังอยู่ครบ'
            onPick={(deck) =>
              update({ deckId: deck.id, leaderId: deck.leaderId ?? '' })
            }
          >
            <button type='button' className={pill(false, 'max-w-56')}>
              <Link2 />
              <span className='truncate'>
                {linked ? `ผูกกับ ${linked.name}` : 'ผูกเด็ค'}
              </span>
            </button>
          </PickDeck>
          <button
            type='button'
            className={pill()}
            onClick={() => void copyPrompt()}
          >
            <Copy /> คัดลอก prompt ให้ AI
          </button>
          <button
            type='button'
            aria-expanded={showPlan}
            className={pill()}
            onClick={() => setShowPlan(!showPlan)}
          >
            <ChevronDown
              className={cn('transition-transform', showPlan && 'rotate-180')}
            />
            {showPlan ? 'ซ่อนแผน' : 'ดูแผน'}
          </button>
          <button type='button' className={dangerPill} onClick={remove}>
            ลบเด็คนี้
          </button>
        </div>
        {showPlan && (
          <div className='grid gap-3 @xl:grid-cols-3'>
            {MATCHUP_FIELDS.map(([key, label, placeholder]) => (
              <div key={key} className='space-y-1'>
                <label
                  htmlFor={`${fieldId}-${key}`}
                  className='text-[13px] font-bold text-muted-foreground'
                >
                  {label}
                </label>
                <Textarea
                  id={`${fieldId}-${key}`}
                  rows={3}
                  className='max-h-60 bg-background'
                  placeholder={placeholder}
                  value={matchup[key]}
                  onChange={(event) => update({ [key]: event.target.value })}
                />
              </div>
            ))}
          </div>
        )}
      </div>
      {children}
    </div>
  )
}
