import { type ReactNode, useId, useMemo, useState } from 'react'
import { ChevronDown, Plus, Search } from 'lucide-react'
import { toast } from 'sonner'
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
import { findCards } from '../data/facets'
import { type Matchup, newMatchup } from '../data/matchups'
import { dangerPill, pill } from './pill'

const TURNS = [
  ['first', 'เล่นก่อน'],
  ['second', 'เล่นหลัง'],
] as const

const FIELDS = [
  ['keep', 'การ์ดที่ควรเก็บ', 'มือเปิดแบบไหนควรเก็บ'],
  ['watch', 'สิ่งที่ต้องระวัง', 'การ์ดหรือจังหวะอันตรายของเขา'],
  ['plan', 'แผนการเล่น', 'เล่นอย่างไรให้ชนะเด็คนี้'],
] as const

function LeaderThumb({ card }: { card: Card | undefined }) {
  if (!card) return null
  return (
    <span className='h-7 w-5 shrink-0 overflow-hidden rounded-[4px]'>
      <CardFace card={card} className='h-full rounded-none border-0' />
    </span>
  )
}

function PickLeader({
  cards,
  onPick,
  children,
}: {
  cards: Card[]
  onPick: (leader: Card) => void
  /** The button that opens the dialog. */
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const leaders = useMemo(
    () => cards.filter((card) => card.type === 'Leader'),
    [cards]
  )
  const found = open ? findCards(leaders, query, {}) : []
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        setQuery('')
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className='flex max-h-[85svh] flex-col sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>เจอเด็คไหน</DialogTitle>
          <DialogDescription>
            เลือกลีดเดอร์ของคู่แข่ง แล้วแก้ชื่อเด็คทีหลังได้
          </DialogDescription>
        </DialogHeader>
        <div className='relative'>
          <Search className='pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
          <input
            type='search'
            aria-label='ค้นหาลีดเดอร์'
            placeholder='ค้นหาด้วยชื่อ รหัส หรือเผ่า…'
            className='h-10 w-full rounded-full border border-input bg-background ps-9 pe-3 text-sm outline-none focus:border-primary'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <ul className='grid min-h-0 grid-cols-3 gap-2 overflow-y-auto p-1 sm:grid-cols-5'>
          {found.map((card) => (
            <li key={card.id}>
              <button
                type='button'
                aria-label={`${card.name} ${card.id}`}
                className='block w-full overflow-hidden rounded-lg border bg-muted outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-ring'
                onClick={() => {
                  onPick(card)
                  setOpen(false)
                }}
              >
                <CardFace
                  card={card}
                  className='aspect-[5/7] rounded-none border-0'
                />
              </button>
            </li>
          ))}
        </ul>
        {found.length === 0 && (
          <p className='py-6 text-center text-sm text-muted-foreground'>
            ไม่พบลีดเดอร์ที่ค้นหา
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** The opposing decks: one tab for each, and the plan against the open one. */
export function MatchupPanel({
  matchups,
  matchup,
  cards,
  byId,
  onOpenId,
  onChange,
  children,
}: {
  matchups: Matchup[]
  /** The open one. */
  matchup: Matchup | undefined
  cards: Card[]
  byId: Map<string, Card>
  onOpenId: (id: string) => void
  onChange: (change: (matchups: Matchup[]) => Matchup[]) => void
  /** The boards of the open matchup. */
  children: ReactNode
}) {
  const fieldId = useId()
  const [showPlan, setShowPlan] = useState(true)

  const add = (leader: Card) => {
    const names = new Set(matchups.map(({ name }) => name))
    let name = leader.name
    for (let number = 2; names.has(name); number++)
      name = `${leader.name} ${number}`
    const added = newMatchup(name, leader.id)
    onChange((all) => [...all, added])
    onOpenId(added.id)
  }

  if (!matchup)
    return (
      <div className='flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center'>
        <p className='font-semibold'>ยังไม่มีเด็คคู่แข่ง</p>
        <p className='max-w-sm text-sm text-muted-foreground'>
          เพิ่มเด็คที่เจอบ่อย แล้วจดวิธีสู้และจัดคอมโบแยกไว้ทีละเด็ค
        </p>
        <PickLeader cards={cards} onPick={add}>
          <button type='button' className={pill(true)}>
            <Plus /> เพิ่มเด็คคู่แข่ง
          </button>
        </PickLeader>
      </div>
    )

  const update = (part: Partial<Matchup>) =>
    onChange((all) =>
      all.map((item) => (item.id === matchup.id ? { ...item, ...part } : item))
    )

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
        {matchups.map(({ id, name, leaderId }) => (
          <button
            key={id}
            type='button'
            aria-pressed={id === matchup.id}
            className={pill(id === matchup.id, 'max-w-56 py-1')}
            onClick={() => onOpenId(id)}
          >
            <LeaderThumb card={byId.get(leaderId)} />
            <span className='truncate'>{name || 'ไม่มีชื่อ'}</span>
          </button>
        ))}
        <PickLeader cards={cards} onPick={add}>
          <button type='button' className={pill()}>
            <Plus /> เพิ่มเด็คคู่แข่ง
          </button>
        </PickLeader>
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
            {TURNS.map(([value, text]) => (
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
            {FIELDS.map(([key, label, placeholder]) => (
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
