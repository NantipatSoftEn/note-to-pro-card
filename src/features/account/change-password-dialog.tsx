import { type FormEvent, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/password-input'
import { authProblem, changePassword } from './session'

const MIN_LENGTH = 7

function ChangePasswordForm({ onDone }: { onDone: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (next.length < MIN_LENGTH)
      return setProblem(`รหัสใหม่ต้องยาวอย่างน้อย ${MIN_LENGTH} ตัว`)
    setBusy(true)
    setProblem(null)
    try {
      await changePassword(current, next)
      toast.success('เปลี่ยนรหัสผ่านแล้ว')
      onDone()
    } catch (error) {
      setProblem(
        authProblem(error, {
          invalid_credentials: 'รหัสผ่านปัจจุบันไม่ถูกต้อง',
          same_password: 'รหัสใหม่ต้องไม่เหมือนรหัสเดิม',
          weak_password: 'รหัสใหม่เดาง่ายเกินไป ลองตั้งให้ยาวขึ้น',
        }) ?? 'เปลี่ยนรหัสผ่านไม่สำเร็จ ลองใหม่อีกครั้ง'
      )
      setBusy(false)
    }
  }

  return (
    <form className='space-y-4' onSubmit={(event) => void submit(event)}>
      <div className='space-y-2'>
        <Label htmlFor='current-password'>รหัสผ่านปัจจุบัน</Label>
        <PasswordInput
          id='current-password'
          autoComplete='current-password'
          required
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
        />
      </div>
      <div className='space-y-2'>
        <Label htmlFor='new-password'>รหัสผ่านใหม่</Label>
        <PasswordInput
          id='new-password'
          autoComplete='new-password'
          required
          value={next}
          onChange={(event) => setNext(event.target.value)}
        />
      </div>
      {problem && (
        <p role='alert' className='text-sm text-destructive'>
          {problem}
        </p>
      )}
      <DialogFooter>
        <Button type='submit' disabled={busy}>
          {busy ? 'กำลังเปลี่ยน' : 'เปลี่ยนรหัสผ่าน'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function ChangePasswordDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-sm'>
        <DialogHeader className='text-start'>
          <DialogTitle>เปลี่ยนรหัสผ่าน</DialogTitle>
          <DialogDescription>
            ครั้งหน้าให้เข้าสู่ระบบด้วยรหัสใหม่นี้
          </DialogDescription>
        </DialogHeader>
        <ChangePasswordForm onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
