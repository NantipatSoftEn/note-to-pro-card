import { type ReactNode, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { startSync } from '@/features/sync/sync'
import {
  checkMember,
  endSession,
  signInWithGoogle,
  useSession,
  watchSession,
} from './session'

// Read once, before the Supabase client clears the address.
const returnedWithError = /[#&?]error=/.test(
  window.location.hash + window.location.search
)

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
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(returnedWithError)

  const signIn = async () => {
    setBusy(true)
    setFailed(false)
    try {
      await signInWithGoogle()
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <Screen>
      <p className='text-sm text-muted-foreground'>
        เข้าสู่ระบบเพื่อดูคลังการ์ด โน้ต และเด็คของคุณ
      </p>
      <Button className='w-full' disabled={busy} onClick={() => void signIn()}>
        {busy ? 'กำลังไปที่ Google' : 'เข้าสู่ระบบด้วย Google'}
      </Button>
      {failed && (
        <p role='alert' className='text-sm text-destructive'>
          เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง
        </p>
      )}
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
