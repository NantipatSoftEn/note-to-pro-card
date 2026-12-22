import { useEffect, useRef, useState } from 'react'
import { Images } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { type Card } from '../data/card'
import { cardIdFromFileName, useSavePhotos } from '../lib/photos'

type Row = { file: File; url: string; cardId: string }

/** Adds photos for several cards, matched by the number in the file name. */
export function AddPhotosDialog({ byId }: { byId: Map<string, Card> }) {
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [rows, setRows] = useState<Row[]>([])
  const savePhotos = useSavePhotos()
  const ready = rows.filter((row) => byId.has(row.cardId))

  // Release the previews when the list changes or the page closes.
  useEffect(
    () => () => rows.forEach((row) => URL.revokeObjectURL(row.url)),
    // Previews stay the same while numbers are typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows.length === 0]
  )

  const pick = (files: File[]) =>
    setRows(
      files.map((file) => ({
        file,
        url: URL.createObjectURL(file),
        cardId: cardIdFromFileName(file.name, (id) => byId.has(id)) ?? '',
      }))
    )

  const save = () =>
    savePhotos.mutate(ready, {
      onSuccess: (failed) => {
        if (failed.length > 0)
          toast.error(`บันทึกรูปไม่สำเร็จ: ${failed.join(', ')}`)
        else toast.success(`ใส่รูปแล้ว ${ready.length} ใบ`)
        setRows([])
        setOpen(false)
      },
    })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setRows([])
      }}
    >
      <DialogTrigger asChild>
        <Button variant='outline'>
          <Images /> ใส่รูปหลายใบ
        </Button>
      </DialogTrigger>
      <DialogContent className='max-h-[90svh] overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>ใส่รูปหลายใบ</DialogTitle>
          <DialogDescription>
            ไฟล์ที่ชื่อมีรหัสการ์ด เช่น OP01-016.jpg จะจับคู่ให้เอง
            รูปอื่นพิมพ์รหัสกำกับได้เลย
            รูปเก็บไว้ในเบราว์เซอร์เครื่องนี้เท่านั้น
          </DialogDescription>
        </DialogHeader>
        <input
          ref={input}
          type='file'
          accept='image/*'
          multiple
          className='hidden'
          aria-label='เลือกรูปการ์ดหลายใบ'
          onChange={(event) => {
            pick([...(event.target.files ?? [])])
            event.target.value = ''
          }}
        />
        <ul className='space-y-3'>
          {rows.map((row, i) => (
            <li key={row.url} className='flex items-center gap-3'>
              <img
                src={row.url}
                alt={row.file.name}
                className='h-16 w-12 shrink-0 rounded border object-cover'
              />
              <div className='min-w-0 flex-1 space-y-1'>
                <Input
                  aria-label={`รหัสการ์ดของ ${row.file.name}`}
                  placeholder='รหัสการ์ด เช่น OP01-016'
                  value={row.cardId}
                  onChange={(event) => {
                    const cardId = event.target.value.trim().toUpperCase()
                    setRows((current) =>
                      current.map((item, at) =>
                        at === i ? { ...item, cardId } : item
                      )
                    )
                  }}
                />
                <p className='truncate text-xs text-muted-foreground'>
                  {byId.get(row.cardId)?.name ?? 'ยังไม่ตรงกับการ์ดใบไหน'}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant='outline' onClick={() => input.current?.click()}>
            เลือกรูป
          </Button>
          <Button
            disabled={ready.length === 0 || savePhotos.isPending}
            onClick={save}
          >
            บันทึก {ready.length} ใบ
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
