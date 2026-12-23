import { ImageDown, Plus, StickyNote } from 'lucide-react'
import { toast } from 'sonner'
import { type Deck } from '@/stores/collection-store'
import { downloadBlob } from '@/lib/download'
import { type Card } from '@/features/cards/data/card'
import { type deckRows } from '../data/rules'
import { drawComboImage } from '../lib/combo-image'
import { type ChangeCombos, type useComboEditor } from '../lib/use-combo-editor'
import { ComboBoard } from './combo-board'
import { ComboTray } from './combo-tray'
import { dangerPill, pill } from './pill'

/** The boards of a deck: one tab for each combo, and the open one below. */
export function ComboPanel({
  deck,
  editor: { combo, update, add, placeCard, placeNote },
  byId,
  leader,
  rows,
  onOpenId,
  onChange,
  onOpen,
}: {
  deck: Deck
  editor: ReturnType<typeof useComboEditor>
  byId: Map<string, Card>
  leader: Card | undefined
  rows: ReturnType<typeof deckRows>
  onOpenId: (id: string) => void
  onChange: ChangeCombos
  onOpen: (card: Card) => void
}) {
  const combos = deck.combos ?? []

  if (!combo)
    return (
      <div className='flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center'>
        <p className='font-semibold'>เด็คนี้ยังไม่มีคอมโบ</p>
        <p className='max-w-sm text-sm text-muted-foreground'>
          สร้างบอร์ด แล้วลากการ์ดในเด็คมาวางและโยงเส้น
          เพื่อดูว่าการ์ดแต่ละใบทำงานร่วมกันอย่างไร
        </p>
        <button type='button' className={pill(true)} onClick={add}>
          <Plus /> คอมโบใหม่
        </button>
      </div>
    )

  const remove = () => {
    const index = combos.indexOf(combo)
    onChange((all) => all.filter(({ id }) => id !== combo.id))
    toast(`ลบ ${combo.name} แล้ว`, {
      action: {
        label: 'เลิกทำ',
        onClick: () => {
          onChange((all) => [
            ...all.slice(0, index),
            combo,
            ...all.slice(index),
          ])
          onOpenId(combo.id)
        },
      },
    })
  }

  const saveImage = async () => {
    try {
      const name = `${deck.name} ${combo.name}`
        .replace(/[\\/:*?"<>|]/g, '')
        .trim()
      downloadBlob(
        await drawComboImage(deck.name, combo, byId),
        `${name || 'combo'}.png`
      )
    } catch {
      toast.error('สร้างรูปคอมโบไม่สำเร็จ')
    }
  }

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div className='flex flex-wrap items-center gap-2 border-b p-3'>
        {combos.map(({ id, name }) => (
          <button
            key={id}
            type='button'
            aria-pressed={id === combo.id}
            className={pill(id === combo.id, 'max-w-48')}
            onClick={() => onOpenId(id)}
          >
            <span className='truncate'>{name || 'ไม่มีชื่อ'}</span>
          </button>
        ))}
        <button type='button' className={pill()} onClick={add}>
          <Plus /> คอมโบใหม่
        </button>
      </div>
      <div className='flex flex-wrap items-center gap-2 border-b p-3'>
        <input
          aria-label='ชื่อคอมโบ'
          placeholder='ชื่อคอมโบ'
          className='h-9 min-w-32 flex-1 rounded-lg border border-input bg-background px-3 text-sm outline-none focus:border-primary'
          value={combo.name}
          onChange={(event) =>
            update((current) => ({ ...current, name: event.target.value }))
          }
        />
        <button type='button' className={pill()} onClick={placeNote}>
          <StickyNote /> แปะโน้ต
        </button>
        <button
          type='button'
          className={pill()}
          disabled={combo.cards.length === 0}
          onClick={() => void saveImage()}
        >
          <ImageDown /> บันทึกเป็นรูป
        </button>
        <button type='button' className={dangerPill} onClick={remove}>
          ลบคอมโบ
        </button>
      </div>
      {/* Wide screens have the same cards in the panel beside the board. */}
      <div className='border-b @4xl/builder:hidden'>
        <ComboTray
          leader={leader}
          rows={rows}
          onPlace={placeCard}
          className='flex gap-2 overflow-x-auto p-3 *:w-16'
        />
      </div>
      <div className='relative h-[65svh] min-h-96 @4xl/builder:h-auto @4xl/builder:min-h-[34rem] @4xl/builder:flex-1'>
        <ComboBoard
          // Another combo starts with its own view and selection.
          key={combo.id}
          combo={combo}
          byId={byId}
          inDeck={(cardId) => cardId === deck.leaderId || cardId in deck.cards}
          onChange={update}
          onOpen={onOpen}
        >
          {combo.cards.length === 0 && (
            <p className='pointer-events-none absolute inset-0 grid place-items-center p-8 text-center text-sm text-muted-foreground'>
              ลากการ์ดมาวางตรงนี้ หรือแตะการ์ดเพื่อวาง
            </p>
          )}
        </ComboBoard>
      </div>
      <p className='border-t px-3 py-2 text-xs text-muted-foreground'>
        กดดาวเพื่อตั้งเป็นคีย์การ์ด · ลากปุ่มลูกศรไปหาการ์ดอีกใบเพื่อโยงเส้น
        หรือแตะลูกศรแล้วแตะการ์ดปลายทาง · กดที่เส้นเพื่อพิมพ์ข้อความ
      </p>
    </div>
  )
}
