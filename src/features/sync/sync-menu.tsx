import { type FormEvent, useEffect, useState } from 'react'
import { Cloud, CloudOff, LogOut, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { PasswordInput } from '@/components/password-input'
import {
  signIn,
  signOut,
  startSync,
  syncAvailable,
  syncNow,
  useSync,
} from './sync'

const STATUS_TEXT = {
  idle: 'รอซิงก์',
  syncing: 'กำลังซิงก์',
  synced: 'ซิงก์แล้ว',
  error: 'ซิงก์ไม่สำเร็จ',
}

function SignInDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setFailed(false)
    try {
      await signIn(String(form.get('email')), String(form.get('password')))
      onOpenChange(false)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-sm'>
        <DialogHeader>
          <DialogTitle>เข้าสู่ระบบเพื่อซิงก์</DialogTitle>
          <DialogDescription>
            โน้ต เด็ค และการ์ดที่เพิ่มเองจะตามไปทุกเครื่องที่ใช้บัญชีเดียวกัน
            ข้อมูลที่มีในเครื่องนี้จะถูกรวมเข้าไปด้วย
          </DialogDescription>
        </DialogHeader>
        <form className='grid gap-4' onSubmit={(event) => void submit(event)}>
          <div className='grid gap-2'>
            <Label htmlFor='sync-email'>อีเมล</Label>
            <Input
              id='sync-email'
              name='email'
              type='email'
              autoComplete='username'
              required
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='sync-password'>รหัสผ่าน</Label>
            <PasswordInput
              id='sync-password'
              name='password'
              autoComplete='current-password'
              required
            />
          </div>
          {failed && (
            <p role='alert' className='text-sm text-destructive'>
              เข้าสู่ระบบไม่สำเร็จ ตรวจอีเมล รหัสผ่าน และอินเทอร์เน็ต
              แล้วลองใหม่
            </p>
          )}
          <Button type='submit' disabled={busy}>
            {busy ? 'กำลังเข้าสู่ระบบ' : 'เข้าสู่ระบบ'}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** The account and sync status at the bottom of the sidebar. */
export function SyncMenu() {
  const { email, status } = useSync()
  const [signingIn, setSigningIn] = useState(false)
  useEffect(startSync, [])

  if (!syncAvailable) return null

  const leave = async () => {
    if (!(await signOut()))
      toast.error('ยังออกจากระบบไม่ได้ เพราะซิงก์ข้อมูลล่าสุดไม่สำเร็จ')
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        {email ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton size='lg'>
                {status === 'error' ? <CloudOff /> : <Cloud />}
                <span className='grid min-w-0'>
                  <span className='truncate'>{email}</span>
                  <span
                    role='status'
                    className='truncate text-xs text-muted-foreground'
                  >
                    {STATUS_TEXT[status]}
                  </span>
                </span>
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent side='top' align='start'>
              <DropdownMenuItem onSelect={() => void syncNow()}>
                <RefreshCw /> ซิงก์ตอนนี้
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => void leave()}>
                <LogOut /> ออกจากระบบ
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <SidebarMenuButton onClick={() => setSigningIn(true)}>
            <Cloud /> <span>เข้าสู่ระบบเพื่อซิงก์</span>
          </SidebarMenuButton>
        )}
      </SidebarMenuItem>
      <SignInDialog open={signingIn} onOpenChange={setSigningIn} />
    </SidebarMenu>
  )
}
