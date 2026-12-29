import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { type Cards } from '@/features/lethal/data/card-rules'
import { MatchId } from './components/match-id'
import { NameFields } from './components/player-names'
import { cardName } from './data/action-text'
import { type ImportedReplay, readHar, ReplayFileError } from './data/read-har'
import { otherSeat, type Seat } from './data/replay'
import { REPLAYS_KEY, saveReplay } from './replays-api'

const STEPS = [
  'เปิดหน้ารีเพลย์ใน oplaytcg.com ด้วย Chrome บนคอม กด F12 แล้วเลือกแท็บ Network',
  'เลือกตัวกรอง All เพื่อให้ไฟล์มีชื่อผู้เล่น รีเฟรชหน้า แล้วกดเล่นรีเพลย์จนจบเกม โดยเปิดหน้าต่างนั้นค้างไว้',
  'กดลูกศรชี้ลงบนแถบของแท็บ Network แล้วเลือกแบบ sanitized เพื่อบันทึกไฟล์ .har',
  'ลากไฟล์มาวางในกรอบด้านล่าง',
]

/** Reads a HAR file on this device and saves only the game that is in it. */
export function ImportReplay({
  cards,
  onDone,
}: {
  cards: Cards
  onDone: (id: string) => void
}) {
  const [game, setGame] = useState<ImportedReplay | null>(null)
  const [seat, setSeat] = useState<Seat>(0)
  const [problem, setProblem] = useState('')
  const [isReading, setReading] = useState(false)
  const [isOver, setOver] = useState(false)
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: (imported: ImportedReplay) => saveReplay(imported, seat),
    onSuccess: async (id) => {
      await queryClient.invalidateQueries({ queryKey: REPLAYS_KEY })
      onDone(id)
    },
    onError: () => setProblem('บันทึกรีเพลย์ไม่สำเร็จ ลองใหม่อีกครั้ง'),
  })

  const read = async (file: File | undefined) => {
    if (!file) return
    setGame(null)
    setProblem('')
    setReading(true)
    try {
      const imported = readHar(await file.text())
      setGame(imported)
      setSeat(imported.replay.seat)
    } catch (error) {
      setProblem(
        error instanceof ReplayFileError ? error.message : 'อ่านไฟล์นี้ไม่ได้'
      )
    } finally {
      setReading(false)
    }
  }
  const found = game?.replay.frames.length ?? 0

  return (
    <div className='space-y-4'>
      <ol className='list-decimal space-y-1 ps-5 text-sm'>
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <label
        className={cn(
          'flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center text-sm focus-within:ring-2 focus-within:ring-ring hover:bg-accent/50',
          isOver && 'border-foreground bg-accent'
        )}
        onDragOver={(event) => {
          event.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          void read(event.dataTransfer.files[0])
        }}
      >
        <Upload className='size-6' />
        {isReading
          ? 'กำลังอ่านไฟล์'
          : 'ลากไฟล์ .har มาวาง หรือกดเพื่อเลือกไฟล์'}
        <input
          type='file'
          accept='.har,.json'
          aria-label='ไฟล์ HAR'
          className='sr-only'
          onChange={(event) => {
            void read(event.target.files?.[0])
            // Lets the same file be picked again.
            event.target.value = ''
          }}
        />
      </label>
      {problem && (
        <p role='alert' className='text-sm text-destructive'>
          {problem}
        </p>
      )}
      {game && (
        <>
          <p className='text-sm'>
            พบกระดาน {found} จังหวะ{' '}
            {game.missing > 0
              ? `แต่ขาดไป ${game.missing} จังหวะ ถ้าอยากได้ครบให้กดเล่นจนจบแล้วบันทึกไฟล์ใหม่`
              : 'ครบทั้งเกม'}{' '}
            · แมตช์ <MatchId id={game.matchId} />
          </p>
          <RadioGroup
            aria-label='ฝั่งของคุณ'
            value={String(seat)}
            onValueChange={(value) => setSeat(value === '1' ? 1 : 0)}
          >
            <p className='text-sm font-medium'>ฝั่งของคุณ</p>
            {([0, 1] as const).map((value) => {
              const { leader } = game.replay.decks[value]
              return (
                <Label key={value} className='rounded-md border p-3'>
                  <RadioGroupItem value={String(value)} />
                  {cardName(cards)(leader)} ({leader})
                  {game.names[value] && ` · ${game.names[value]}`}
                </Label>
              )
            })}
          </RadioGroup>
          <NameFields
            names={{ me: game.names[seat], foe: game.names[otherSeat(seat)] }}
            onNames={({ me, foe }) =>
              setGame({ ...game, names: seat === 0 ? [me, foe] : [foe, me] })
            }
          />
          <p className='text-xs text-muted-foreground'>
            เว้นชื่อว่างไว้ได้ แล้วเติมทีหลังในหน้ารีเพลย์
          </p>
          <Button
            className='w-full'
            disabled={save.isPending}
            onClick={() => save.mutate(game)}
          >
            {save.isPending ? 'กำลังบันทึก' : 'บันทึกรีเพลย์'}
          </Button>
        </>
      )}
      <p className='text-xs text-muted-foreground'>
        เว็บอ่านไฟล์ในเครื่องของคุณ และเก็บเฉพาะข้อมูลเกม
        ไม่เก็บรหัสหรือข้อมูลล็อกอินที่อยู่ในไฟล์
      </p>
    </div>
  )
}
