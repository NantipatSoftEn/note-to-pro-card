import { type ReactNode, useState } from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import {
  ImageDown,
  Maximize,
  Minimize,
  PanelLeft,
  Plus,
  SquareDashed,
  StickyNote,
} from 'lucide-react'
import { toast } from 'sonner'
import { downloadBlob } from '@/lib/download'
import { type Card } from '@/features/cards/data/card'
import { type Combo } from '../data/combos'
import { drawComboImage } from '../lib/combo-image'
import { type ChangeCombos, type useComboEditor } from '../lib/use-combo-editor'
import { ComboBoard } from './combo-board'
import { dangerPill, pill, raised } from './pill'

type ComboPanelProps = {
  /** What the combos belong to, for the picture and the full screen. */
  title: string
  combos: Combo[]
  editor: ReturnType<typeof useComboEditor>
  byId: Map<string, Card>
  inDeck: (cardId: string, foe?: boolean) => boolean
  /** The cards to place, laid out by the given classes. */
  tray: (className: string) => ReactNode
  /** Shown while there is no board. */
  empty: { title: string; text: string }
  dirty: boolean
  onSave: () => void
  onOpenId: (id: string) => void
  onChange: ChangeCombos
  onOpen: (card: Card) => void
}

const STRIP = 'flex gap-2 overflow-x-auto p-3 *:w-16'

/** The boards of a deck: one tab for each combo, and the open one below. */
export function ComboPanel({
  title,
  combos,
  editor: { combo, update, add, placeNote },
  byId,
  inDeck,
  tray,
  empty,
  dirty,
  onSave,
  onOpenId,
  onChange,
  onOpen,
}: ComboPanelProps) {
  const [full, setFull] = useState(false)
  const [drawing, setDrawing] = useState(false)
  const [showTray, setShowTray] = useState(false)

  if (!combo)
    return (
      <div className='flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center'>
        <p className='font-semibold'>{empty.title}</p>
        <p className='max-w-sm text-sm text-muted-foreground'>{empty.text}</p>
        <button type='button' className={pill(true)} onClick={add}>
          <Plus /> คอมโบใหม่
        </button>
      </div>
    )

  const isEmpty = combo.cards.length === 0 && !combo.dons?.length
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
      const name = `${title} ${combo.name}`.replace(/[\\/:*?"<>|]/g, '').trim()
      downloadBlob(
        await drawComboImage(title, combo, byId),
        `${name || 'combo'}.png`
      )
    } catch {
      toast.error('สร้างรูปคอมโบไม่สำเร็จ')
    }
  }

  const tabs = (
    <>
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
    </>
  )
  const noteButton = (
    <button type='button' className={pill()} onClick={placeNote}>
      <StickyNote /> แปะโน้ต
    </button>
  )
  const frameButton = (
    <button
      type='button'
      aria-pressed={drawing}
      title='ลากบนบอร์ดเพื่อตีกรอบรอบการ์ดที่เป็นกลุ่มเดียวกัน'
      className={pill(drawing)}
      onClick={() => setDrawing(!drawing)}
    >
      <SquareDashed /> ตีกรอบ
    </button>
  )
  const board = (
    <ComboBoard
      // Another combo starts with its own view and selection.
      key={combo.id}
      combo={combo}
      byId={byId}
      inDeck={inDeck}
      onChange={update}
      onOpen={onOpen}
      drawing={drawing}
      onDrawn={() => setDrawing(false)}
    >
      {isEmpty && !drawing && (
        <p className='pointer-events-none absolute inset-0 grid place-items-center p-8 text-center text-sm text-muted-foreground'>
          ลากการ์ดมาวางตรงนี้ หรือแตะการ์ดเพื่อวาง
        </p>
      )}
    </ComboBoard>
  )

  return (
    <div className='flex min-h-0 flex-1 flex-col'>
      <div className='flex flex-wrap items-center gap-2 border-b p-3'>
        {tabs}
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
        <button
          type='button'
          className={pill(true)}
          onClick={() => setFull(true)}
        >
          <Maximize /> เต็มจอ
        </button>
        {noteButton}
        {frameButton}
        <button
          type='button'
          className={pill()}
          disabled={isEmpty}
          onClick={() => void saveImage()}
        >
          <ImageDown /> บันทึกเป็นรูป
        </button>
        <button type='button' className={dangerPill} onClick={remove}>
          ลบคอมโบ
        </button>
      </div>
      {/* Wide screens have the same cards in the panel beside the board. */}
      <div className='border-b @4xl/builder:hidden'>{tray(STRIP)}</div>
      <div className='relative h-[65svh] min-h-96 @4xl/builder:h-auto @4xl/builder:min-h-[34rem] @4xl/builder:flex-1'>
        {/* One board at a time, because both would share one view. */}
        {!full && board}
      </div>
      <p className='border-t px-3 py-2 text-xs text-muted-foreground'>
        กดดาวเพื่อตั้งเป็นคีย์การ์ด · ลากปุ่มลูกศรไปหาการ์ดอีกใบเพื่อโยงเส้น
        หรือแตะลูกศรแล้วแตะการ์ดปลายทาง · กดที่เส้นเพื่อพิมพ์ข้อความ ·
        กดตีกรอบแล้วลากบนบอร์ดเพื่อจัดกลุ่ม ลากกรอบแล้วของข้างในไปด้วย ·
        วางกองด้งบนการ์ดเพื่อติดด้ง แตะกองด้งเพื่อใส่จำนวน
      </p>
      {/* Not modal, so that messages and card details over it still work. */}
      <DialogPrimitive.Root open={full} onOpenChange={setFull} modal={false}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Content
            aria-describedby={undefined}
            className='fixed inset-0 z-50 flex flex-col bg-card text-foreground outline-none'
            onOpenAutoFocus={(event) => {
              // Keeps the focus off the first button, but inside for Escape.
              event.preventDefault()
              ;(event.currentTarget as HTMLElement).focus()
            }}
            onInteractOutside={(event) => event.preventDefault()}
          >
            <DialogPrimitive.Title className='sr-only'>
              {title} {combo.name}
            </DialogPrimitive.Title>
            <div className='flex items-center gap-2 border-b p-2'>
              <button
                type='button'
                aria-pressed={showTray}
                className={pill(showTray)}
                onClick={() => setShowTray(!showTray)}
              >
                <PanelLeft /> การ์ด
              </button>
              <div className='flex min-w-0 flex-1 items-center gap-2 overflow-x-auto p-0.5'>
                {tabs}
                {noteButton}
                {frameButton}
              </div>
              <button
                type='button'
                className={raised(true)}
                disabled={!dirty}
                onClick={onSave}
              >
                บันทึก
              </button>
              <DialogPrimitive.Close
                className={pill(true)}
                aria-label='ออกจากเต็มจอ'
              >
                <Minimize />
                <span className='max-sm:hidden'>ออกจากเต็มจอ</span>
              </DialogPrimitive.Close>
            </div>
            <div className='flex min-h-0 flex-1 flex-col md:flex-row'>
              {showTray && (
                <div className='shrink-0 max-md:border-b md:w-72 md:overflow-y-auto md:border-e'>
                  {tray(`${STRIP} md:grid md:grid-cols-3 md:*:w-auto`)}
                </div>
              )}
              <div className='relative min-h-0 min-w-0 flex-1'>
                {full && board}
              </div>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  )
}
