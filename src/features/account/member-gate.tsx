import { type FormEvent, type ReactNode, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/password-input'
import { startSync } from '@/features/sync/sync'
import {
  authProblem,
  checkMember,
  endSession,
  signIn,
  useSession,
  watchSession,
} from './session'

function Screen({ children }: { children: ReactNode }) {
  return (
    <main className='grid min-h-svh place-items-center p-6'>
      <div className='w-full max-w-sm space-y-4 text-center'>
        <h1 className='text-2xl font-bold tracking-tight'>Note to Pro Card</h1>
        {children}
      </div>
    </main>
  )
}

function SignInScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setProblem(null)
    try {
      await signIn(email.trim(), password)
    } catch (error) {
      setProblem(
        authProblem(error, {
          invalid_credentials: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
        }) ?? 'เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง'
      )
      setBusy(false)
    }
  }

  return (
    <Screen>
      <p className='text-sm text-muted-foreground'>
        เข้าสู่ระบบเพื่อดูคลังการ์ด โน้ต และเด็คของคุณ
      </p>
      <form
        className='space-y-4 text-start'
        onSubmit={(event) => void submit(event)}
      >
        <div className='space-y-2'>
          <Label htmlFor='email'>อีเมล</Label>
          <Input
            id='email'
            type='email'
            autoComplete='username'
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className='space-y-2'>
          <Label htmlFor='password'>รหัสผ่าน</Label>
          <PasswordInput
            id='password'
            autoComplete='current-password'
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {problem && (
          <p role='alert' className='text-sm text-destructive'>
            {problem}
          </p>
        )}
        <Button type='submit' className='w-full' disabled={busy}>
          {busy ? 'กำลังเข้าสู่ระบบ' : 'เข้าสู่ระบบ'}
        </Button>
      </form>
      <p className='text-xs text-muted-foreground'>
        ลืมรหัสผ่าน ให้เจ้าของเว็บรีเซ็ตให้
      </p>
    </Screen>
  )
}

/** Shows the site to members only. The database enforces the same rule. */
export function MemberGate({ children }: { children: ReactNode }) {
  const { status, userId, email } = useSession()
  useEffect(watchSession, [])
  const memberId = status === 'member' ? userId : null
  useEffect(() => (memberId ? startSync(memberId) : undefined), [memberId])

  if (!supabase)
    return (
      <Screen>
        <p role='alert' className='text-sm'>
          เว็บนี้ยังไม่ได้ตั้งค่า Supabase จึงเข้าสู่ระบบไม่ได้
        </p>
      </Screen>
    )
  if (status === 'member') return children
  if (status === 'signed-out') return <SignInScreen />
  if (status === 'loading')
    return (
      <Screen>
        <p
          role='status'
          className='flex items-center justify-center gap-2 text-sm text-muted-foreground'
        >
          <Loader2 className='size-4 animate-spin' /> กำลังตรวจสอบบัญชี
        </p>
      </Screen>
    )
  return (
    <Screen>
      <p role='alert' className='text-sm wrap-anywhere'>
        {status === 'not-member'
          ? `${email ?? 'บัญชีนี้'} ยังไม่ได้รับสิทธิ์เข้าใช้ ขอให้เจ้าของเว็บเพิ่มอีเมลนี้ก่อน`
          : 'ตรวจสอบสิทธิ์ไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่'}
      </p>
      <div className='flex justify-center gap-2'>
        <Button onClick={() => void checkMember()}>ลองใหม่</Button>
        <Button variant='outline' onClick={() => void endSession()}>
          ใช้บัญชีอื่น
        </Button>
      </div>
    </Screen>
  )
}
