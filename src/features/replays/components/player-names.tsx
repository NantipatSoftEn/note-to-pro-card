import { type FormEvent, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { UserPen } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { type Owner } from '@/features/lethal/data/puzzle'
import {
  type FullReplayRow,
  type Names,
  replayKey,
  REPLAYS_KEY,
  saveNames,
} from '../replays-api'

const FIELDS: [Owner, string][] = [
  ['me', 'ชื่อของคุณ'],
  ['foe', 'ชื่อคู่แข่ง'],
]

export function NameFields({
  names,
  onNames,
}: {
  names: Names
  onNames: (names: Names) => void
}) {
  return (
    <div className='grid gap-3 sm:grid-cols-2'>
      {FIELDS.map(([owner, label]) => (
        <Label key={owner} className='flex-col items-start'>
          {label}
          <Input
            maxLength={100}
            autoComplete='off'
            value={names[owner]}
            onChange={(event) =>
              onNames({ ...names, [owner]: event.target.value })
            }
          />
        </Label>
      ))}
    </div>
  )
}

/** Lets the user fill in who played, for files that do not tell. */
export function EditNames({ id, names }: { id: string; names: Names }) {
  const [draft, setDraft] = useState<Names | null>(null)
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: (changed: Names) => saveNames(id, changed),
    onSuccess: (_, changed) => {
      queryClient.setQueryData<FullReplayRow | null>(
        replayKey(id),
        (row) =>
          row && {
            ...row,
            my_name: changed.me.trim(),
            foe_name: changed.foe.trim(),
          }
      )
      setDraft(null)
      // Only the list. Reading the game again could undo a note.
      return queryClient.invalidateQueries({
        queryKey: REPLAYS_KEY,
        exact: true,
      })
    },
    onError: () => toast.error('บันทึกชื่อไม่สำเร็จ ลองใหม่อีกครั้ง'),
  })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (draft) save.mutate(draft)
  }
  return (
    <Dialog
      open={draft !== null}
      onOpenChange={(open) => setDraft(open ? names : null)}
    >
      <DialogTrigger asChild>
        <Button size='sm' variant='outline'>
          <UserPen /> ชื่อผู้เล่น
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ชื่อผู้เล่น</DialogTitle>
          <DialogDescription>
            สมาชิกที่เปิดจากลิงก์แชร์จะเห็นชื่อนี้ด้วย
          </DialogDescription>
        </DialogHeader>
        {draft && (
          <form className='space-y-4' onSubmit={submit}>
            <NameFields names={draft} onNames={setDraft} />
            <Button className='w-full' disabled={save.isPending}>
              {save.isPending ? 'กำลังบันทึก' : 'บันทึกชื่อ'}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
