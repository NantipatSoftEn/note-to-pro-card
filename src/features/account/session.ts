import { isAuthError } from '@supabase/supabase-js'
import { create } from 'zustand'
import { supabase } from '@/lib/supabase'

type Session = {
  status:
    | 'loading'
    | 'signed-out'
    /** Signed in, but the address is not on the list of members. */
    | 'not-member'
    /** Signed in, but the list could not be read. */
    | 'error'
    | 'member'
  userId: string | null
  email: string | null
  /** Whether the user may change the list of members. */
  isOwner: boolean
}

const signedOut: Session = {
  status: 'signed-out',
  userId: null,
  email: null,
  isOwner: false,
}

export const useSession = create<Session>()(() => ({
  ...signedOut,
  status: 'loading',
}))

/** Asks the server whether the signed-in user is on the list of members. */
export async function checkMember() {
  const { userId } = useSession.getState()
  if (!supabase || !userId) return
  useSession.setState({ status: 'loading' })
  const [{ data, error }, owner] = await Promise.all([
    supabase.rpc('is_member'),
    supabase.rpc('is_owner'),
  ])
  // The user may have signed out or changed account during the wait.
  if (useSession.getState().userId !== userId) return
  useSession.setState({
    status: error ? 'error' : data === true ? 'member' : 'not-member',
    isOwner: owner.data === true,
  })
}

/** Follows the sign-in state. Returns a stop function. */
export function watchSession(): () => void {
  if (!supabase) return () => {}
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user
    if (!user) {
      useSession.setState(signedOut)
      return
    }
    // This also runs on token refreshes, which need no new check.
    if (user.id === useSession.getState().userId) return
    useSession.setState({
      status: 'loading',
      userId: user.id,
      email: user.email ?? null,
      isOwner: false,
    })
    // The Supabase client must not be called from inside this callback.
    setTimeout(() => void checkMember(), 0)
  })
  return () => data.subscription.unsubscribe()
}

export async function signIn(email: string, password: string) {
  if (!supabase) throw new Error('Supabase is not configured')
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

/** Changes the password of the signed-in user, who must know the current one. */
export async function changePassword(current: string, next: string) {
  const { email } = useSession.getState()
  if (!supabase || !email) throw new Error('Not signed in')
  // Supabase only checks the current password when the project asks for it.
  await signIn(email, current)
  const { error } = await supabase.auth.updateUser({
    password: next,
    current_password: current,
  })
  if (error) throw error
}

/** The message for a sign-in error, or undefined when none of them fits. */
export function authProblem(
  error: unknown,
  messages: Record<string, string>
): string | undefined {
  if (!isAuthError(error) || !error.code) return undefined
  if (error.code === 'over_request_rate_limit')
    return 'ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่'
  return messages[error.code]
}

/** Signs out on this device only. */
export async function endSession() {
  await supabase?.auth.signOut({ scope: 'local' })
}
