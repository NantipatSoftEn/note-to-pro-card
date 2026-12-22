import { type ReactNode, useRef, useState } from 'react'
import { ExternalLink, ImagePlus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useCollection } from '@/stores/collection-store'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { type Card, colorLabel, isSpoiler, typeLabel } from '../data/card'
import { thaiName, thaiTraits } from '../data/thai'
import { useCardPhoto, useSavePhoto } from '../lib/photos'
import { CardFace } from './card-face'
import { EffectView } from './effect-view'

function PhotoButtons({ card }: { card: Card }) {
  const input = useRef<HTMLInputElement>(null)
  const photo = useCardPhoto(card.id)
  const savePhoto = useSavePhoto(card.id)

  const save = (file: File | null) =>
    savePhoto.mutate(file, {
      onError: () => toast.error('บันทึกรูปไม่สำเร็จ ลองใช้ไฟล์รูปอื่น'),
    })

  return (
    <div className='flex gap-2'>
      <input
        ref={input}
        type='file'
        accept='image/*'
        className='hidden'
        aria-label='เลือกรูปการ์ด'
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) save(file)
          event.target.value = ''
        }}
      />
      <Button
        size='sm'
        variant='outline'
        className='flex-1'
        disabled={savePhoto.isPending}
        onClick={() => input.current?.click()}
      >
        <ImagePlus /> {photo ? 'เปลี่ยนรูป' : 'ใส่รูปของฉัน'}
      </Button>
      {photo && (
        <Button
          size='sm'
          variant='outline'
          aria-label='ลบรูป'
          onClick={() => save(null)}
        >
          <Trash2 />
        </Button>
      )}
    </div>
  )
}

function NoteForm({ card }: { card: Card }) {
  const note = useCollection((state) => state.notes[card.id])
  const saveNote = useCollection((state) => state.saveNote)
  const [text, setText] = useState(note?.text ?? '')
  const [thai, setThai] = useState(note?.thai ?? '')
  const changed = text !== (note?.text ?? '') || thai !== (note?.thai ?? '')

  return (
    <form
      className='space-y-4'
      onSubmit={(event) => {
        event.preventDefault()
        saveNote(card.id, { text, thai })
        toast.success('บันทึกโน้ตแล้ว')
      }}
    >
      <div className='space-y-2'>
        <Label htmlFor='card-note'>โน้ตของฉัน</Label>
        <Textarea
          id='card-note'
          rows={5}
          placeholder='เช่น ใช้คู่กับใบไหนดี ควรเก็บไว้ตอนไหน แพ้ทางอะไร'
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      </div>
      <div className='space-y-2'>
        <Label htmlFor='card-thai'>คำแปลของฉัน (แสดงแทนคำแปลอัตโนมัติ)</Label>
        <Textarea
          id='card-thai'
          rows={3}
          value={thai}
          onChange={(event) => setThai(event.target.value)}
        />
      </div>
      <Button type='submit' disabled={!changed}>
        บันทึกโน้ต
      </Button>
    </form>
  )
}

type CardSheetProps = {
  card: Card | null
  onClose: () => void
  action?: ReactNode
}

export function CardSheet({ card, onClose, action }: CardSheetProps) {
  const ownThai = useCollection((state) =>
    card ? state.notes[card.id]?.thai : undefined
  )
  const deleteCustomCard = useCollection((state) => state.deleteCustomCard)

  return (
    <Sheet open={card !== null} onOpenChange={(open) => !open && onClose()}>
      {card && (
        <SheetContent className='w-full gap-0 overflow-y-auto sm:max-w-lg'>
          <SheetHeader className='pe-12'>
            <SheetTitle className='text-xl'>{card.name}</SheetTitle>
            {thaiName(card.name) && (
              <p className='text-sm font-medium'>{thaiName(card.name)}</p>
            )}
            <SheetDescription>
              {card.id}
              {card.setName && ` · ${card.setName}`}
            </SheetDescription>
          </SheetHeader>
          <div className='space-y-6 px-4 pb-8'>
            <div className='flex gap-4'>
              <div className='w-40 shrink-0 space-y-2'>
                <CardFace card={card} fullSize />
                <PhotoButtons card={card} />
                {!card.custom && (
                  <a
                    className='flex items-center justify-center gap-1 text-xs underline underline-offset-4'
                    href={`https://en.onepiece-cardgame.com/cardlist/?freewords=${card.id}`}
                    target='_blank'
                    rel='noreferrer'
                  >
                    ดูรูปที่เว็บทางการ <ExternalLink className='size-3' />
                  </a>
                )}
              </div>
              <div className='min-w-0 space-y-3 text-sm'>
                <div className='flex flex-wrap gap-1'>
                  <Badge>{typeLabel[card.type]}</Badge>
                  {card.colors.map((color) => (
                    <Badge key={color} variant='outline'>
                      {colorLabel[color]}
                    </Badge>
                  ))}
                  {isSpoiler(card) && <Badge variant='secondary'>สปอยล์</Badge>}
                </div>
                {isSpoiler(card) && card.releaseDate && (
                  <p className='text-xs text-muted-foreground'>
                    วางขาย{' '}
                    {new Date(`${card.releaseDate}T00:00`).toLocaleDateString(
                      'th-TH',
                      { dateStyle: 'medium' }
                    )}{' '}
                    ข้อมูลและรูปอาจเปลี่ยน
                  </p>
                )}
                <dl className='grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 [&_dt]:text-muted-foreground'>
                  {(
                    [
                      ['ไลฟ์', card.life],
                      ['คอสต์', card.cost],
                      ['พลัง', card.power],
                      ['เคาน์เตอร์', card.counter],
                      ['คุณสมบัติ', card.attribute],
                      ['ประเภท', card.traits],
                      ['ประเภท (ไทย)', thaiTraits(card.traits) ?? ''],
                      ['ความหายาก', card.rarity],
                    ] as const
                  )
                    .filter(([, value]) => value !== null && value !== '')
                    .map(([label, value]) => (
                      <div key={label} className='contents'>
                        <dt>{label}</dt>
                        <dd className='wrap-break-word'>{value}</dd>
                      </div>
                    ))}
                </dl>
                {action}
              </div>
            </div>

            <section className='space-y-2'>
              <h3 className='font-semibold'>เอฟเฟกต์ภาษาไทย</h3>
              {ownThai ? (
                <p className='text-sm leading-relaxed whitespace-pre-wrap'>
                  {ownThai}
                </p>
              ) : (
                <EffectView effect={card.effect} />
              )}
              {card.effect && (
                <Collapsible>
                  <CollapsibleTrigger className='text-sm underline underline-offset-4'>
                    ดูข้อความภาษาอังกฤษ
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <p
                      lang='en'
                      className='pt-2 text-sm leading-relaxed whitespace-pre-wrap text-muted-foreground'
                    >
                      {card.effect}
                    </p>
                  </CollapsibleContent>
                </Collapsible>
              )}
            </section>

            <NoteForm key={card.id} card={card} />

            {card.custom && (
              <Button
                variant='outline'
                onClick={() => {
                  deleteCustomCard(card.id)
                  onClose()
                }}
              >
                <Trash2 /> ลบการ์ดที่เพิ่มเอง
              </Button>
            )}
          </div>
        </SheetContent>
      )}
    </Sheet>
  )
}
