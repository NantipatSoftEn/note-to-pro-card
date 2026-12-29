import { useEffect, useRef, useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { type Notes } from '../data/replay'

/** The note of one turn. Needs the turn as its key. */
export function TurnNote({
  turn,
  notes,
  onNotes,
  onWrite,
}: {
  turn: number
  notes: Notes
  onNotes?: (notes: Notes) => void
  onWrite: () => void
}) {
  const saved = notes[turn] ?? ''
  const [text, setText] = useState(saved)
  const latest = useRef({ text, notes, onNotes })
  const sent = useRef(saved)
  useEffect(() => {
    latest.current = { text, notes, onNotes }
  })
  const save = () => {
    const now = latest.current
    if (now.text === sent.current) return
    sent.current = now.text
    now.onNotes?.({ ...now.notes, [turn]: now.text })
  }
  // The arrow keys can leave the turn while the field still has the text.
  const leave = useRef(save)
  useEffect(() => {
    const { current } = leave
    return () => current()
  }, [])
  const id = `note-${turn}`
  return (
    <div className='space-y-2'>
      <label htmlFor={id} className='font-semibold'>
        โน้ตเทิร์น {turn}
      </label>
      {onNotes ? (
        <>
          <Textarea
            id={id}
            className='mt-2 min-h-32'
            placeholder='คิดอะไรอยู่ตอนนั้น และควรเล่นต่างไปไหม'
            maxLength={5000}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onFocus={onWrite}
            onBlur={save}
          />
          <p className='text-xs text-muted-foreground'>
            บันทึกเองเมื่อออกจากช่องหรือเปลี่ยนเทิร์น
          </p>
        </>
      ) : (
        <p id={id} className='text-sm wrap-anywhere whitespace-pre-wrap'>
          {saved || 'ไม่มีโน้ตในเทิร์นนี้'}
        </p>
      )}
    </div>
  )
}
