import { useMemo, useState } from 'react'
import { type Deck, useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { type Card } from '@/features/cards/data/card'
import { findCards } from '@/features/decks/data/facets'
import { type Zone } from '../data/puzzle'

const PAGE = 48

const fitsZone = (card: Card, zone: Zone) =>
  zone === 'leader'
    ? card.type === 'Leader'
    : zone === 'characters'
      ? card.type === 'Character'
      : zone === 'stage'
        ? card.type === 'Stage'
        : card.type !== 'Leader'

/** Cards that can go to a zone, from the whole library or from one deck. */
export function CardPicker({
  cards,
  zone,
  deckId,
  onDeckId,
  onPick,
}: {
  cards: Card[]
  zone: Zone
  deckId: string
  onDeckId: (deckId: string) => void
  /** Gets an empty number for a card that is not named. */
  onPick: (cardId: string) => void
}) {
  const decks = useCollection((state) => state.decks)
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(PAGE)
  const deck: Deck | undefined = decks.find(({ id }) => id === deckId)
  const found = useMemo(
    () =>
      findCards(
        cards.filter(
          (card) =>
            fitsZone(card, zone) &&
            (!deck || card.id === deck.leaderId || deck.cards[card.id])
        ),
        query,
        {}
      ),
    [cards, zone, deck, query]
  )
  return (
    <div className='space-y-3'>
      <div className='flex flex-wrap gap-2'>
        <Input
          type='search'
          aria-label='ค้นหาการ์ด'
          placeholder='ค้นหาชื่อ รหัส หรือเอฟเฟกต์'
          className='min-w-40 flex-1'
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setLimit(PAGE)
          }}
        />
        <Select value={deck ? deckId : 'all'} onValueChange={onDeckId}>
          <SelectTrigger aria-label='เลือกการ์ดจาก' className='max-w-44'>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value='all'>การ์ดทั้งหมด</SelectItem>
            {decks.map(({ id, name }) => (
              <SelectItem key={id} value={id}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {(zone === 'life' || zone === 'hand') && (
        <Button size='sm' variant='outline' onClick={() => onPick('')}>
          ใส่การ์ดไม่ระบุ
        </Button>
      )}
      <p aria-live='polite' className='text-xs text-muted-foreground'>
        {found.length > 0
          ? `พบ ${found.length.toLocaleString()} ใบ`
          : 'ไม่พบการ์ดที่ใส่ช่องนี้ได้'}
      </p>
      <ul className='grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2'>
        {found.slice(0, limit).map((card) => (
          <li key={card.id}>
            <CardHover card={card}>
              <button
                type='button'
                aria-label={`ใส่ ${card.name} ${card.id}`}
                className='block w-full rounded-lg outline-offset-2 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-ring'
                onClick={() => onPick(card.id)}
              >
                <CardFace card={card} />
              </button>
            </CardHover>
          </li>
        ))}
      </ul>
      {found.length > limit && (
        <Button
          variant='outline'
          className='w-full'
          onClick={() => setLimit((current) => current + PAGE)}
        >
          แสดงเพิ่ม
        </Button>
      )}
    </div>
  )
}
