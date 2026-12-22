import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { Download, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { useCollection } from '@/stores/collection-store'
import { downloadBlob } from '@/lib/download'
import { Button } from '@/components/ui/button'
import { Main } from '@/components/layout/main'
import { CardFace } from '@/features/cards/components/card-face'
import { CardSheet } from '@/features/cards/components/card-sheet'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { type Card } from '@/features/cards/data/card'
import { useCards } from '@/features/cards/data/use-cards'
import { useSync } from '@/features/sync/sync'
import { createBackup, readBackup } from './backup'

function BackupButtons() {
  const input = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const merge = useCollection((state) => state.merge)

  const download = async () => {
    const json = await createBackup(useCollection.getState())
    downloadBlob(
      new Blob([json], { type: 'application/json' }),
      `note-to-pro-card-${new Date().toISOString().slice(0, 10)}.json`
    )
  }

  const restore = async (file: File) => {
    try {
      merge(await readBackup(await file.text()))
      await queryClient.invalidateQueries({ queryKey: ['card-photo'] })
      toast.success('นำเข้าข้อมูลแล้ว')
    } catch {
      toast.error('ไฟล์นี้ไม่ใช่ไฟล์สำรองของเว็บนี้')
    }
  }

  return (
    <div className='flex gap-2'>
      <Button variant='outline' onClick={() => void download()}>
        <Download /> สำรองข้อมูล
      </Button>
      <Button variant='outline' onClick={() => input.current?.click()}>
        <Upload /> นำเข้า
      </Button>
      <input
        ref={input}
        type='file'
        accept='application/json,.json'
        className='hidden'
        aria-label='เลือกไฟล์สำรอง'
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void restore(file)
          event.target.value = ''
        }}
      />
    </div>
  )
}

export function Notes() {
  const cardData = useCards()
  const notes = useCollection((state) => state.notes)
  const email = useSync((state) => state.email)
  const [selected, setSelected] = useState<Card | null>(null)
  const entries = Object.entries(notes).sort(
    ([, a], [, b]) => b.updatedAt - a.updatedAt
  )

  return (
    <>
      <PageHeader />
      <Main className='space-y-4'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>โน้ตของฉัน</h1>
            <p className='text-sm text-muted-foreground'>
              {email
                ? 'โน้ตและเด็คซิงก์กับบัญชีของคุณ ส่วนรูปอยู่ในเบราว์เซอร์เครื่องนี้เท่านั้น'
                : 'โน้ต เด็ค และรูปเก็บไว้ในเบราว์เซอร์เครื่องนี้ สำรองไว้ก่อนล้างข้อมูลหรือเปลี่ยนเครื่อง'}
            </p>
          </div>
          <BackupButtons />
        </div>
        <CardDataStatus {...cardData} />
        {entries.length === 0 && (
          <p className='py-12 text-center text-muted-foreground'>
            ยังไม่มีโน้ต เปิดการ์ดใน{' '}
            <Link to='/cards' className='underline'>
              คลังการ์ด
            </Link>{' '}
            แล้วเขียนโน้ตได้เลย
          </p>
        )}
        <ul className='divide-y'>
          {entries.map(([id, note]) => {
            const card = cardData.byId.get(id)
            return (
              <li key={id}>
                <button
                  type='button'
                  disabled={!card}
                  onClick={() => card && setSelected(card)}
                  className='flex w-full gap-4 py-4 text-start enabled:hover:bg-accent/50'
                >
                  {card && <CardFace card={card} className='w-28 shrink-0' />}
                  <span className='min-w-0 space-y-1'>
                    <span className='block font-semibold'>
                      {card?.name ?? id}
                    </span>
                    <span className='block text-xs text-muted-foreground'>
                      {id}
                    </span>
                    <span className='line-clamp-6 text-sm leading-relaxed whitespace-pre-wrap'>
                      {note.text || note.thai}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </Main>
      <CardSheet card={selected} onClose={() => setSelected(null)} />
    </>
  )
}
