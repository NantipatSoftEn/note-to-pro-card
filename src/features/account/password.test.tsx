import { AuthError } from '@supabase/supabase-js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { ChangePasswordDialog } from './change-password-dialog'
import { MemberGate } from './member-gate'
import { useSession } from './session'

const auth = vi.hoisted(() => ({
  onAuthStateChange: vi.fn(() => ({
    data: { subscription: { unsubscribe: () => {} } },
  })),
  signInWithPassword: vi.fn(),
  updateUser: vi.fn(),
}))
vi.mock('@/lib/supabase', () => ({ supabase: { auth } }))
vi.mock('@/features/sync/sync', () => ({ startSync: vi.fn() }))

const wrongPassword = {
  error: new AuthError('Invalid', 400, 'invalid_credentials'),
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.signInWithPassword.mockResolvedValue({ error: null })
  auth.updateUser.mockResolvedValue({ error: null })
})

describe('signing in', () => {
  it('sends the email and password and explains a refusal', async () => {
    useSession.setState({ status: 'signed-out' })
    auth.signInWithPassword.mockResolvedValue(wrongPassword)
    const { getByLabelText, getByRole } = await render(
      <MemberGate>site</MemberGate>
    )
    await userEvent.fill(getByLabelText('อีเมล'), 'friend@example.com')
    await userEvent.fill(getByLabelText('รหัสผ่าน', { exact: true }), '1234567')
    await userEvent.click(getByRole('button', { name: 'เข้าสู่ระบบ' }))
    await expect.element(getByRole('alert')).toHaveTextContent('ไม่ถูกต้อง')
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'friend@example.com',
      password: '1234567',
    })
  })
})

describe('changing the password', () => {
  const change = async (current: string, next: string) => {
    useSession.setState({ email: 'friend@example.com' })
    const onOpenChange = vi.fn()
    const page = await render(
      <ChangePasswordDialog open onOpenChange={onOpenChange} />
    )
    await userEvent.fill(page.getByLabelText('รหัสผ่านปัจจุบัน'), current)
    await userEvent.fill(page.getByLabelText('รหัสผ่านใหม่'), next)
    await userEvent.click(page.getByRole('button', { name: 'เปลี่ยนรหัสผ่าน' }))
    return { ...page, onOpenChange }
  }

  it('changes it when the current one is right', async () => {
    const { onOpenChange } = await change('1234567', 'better-password')
    await vi.waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false))
    expect(auth.updateUser).toHaveBeenCalledWith({
      password: 'better-password',
      current_password: '1234567',
    })
  })

  it('leaves it alone when the current one is wrong', async () => {
    auth.signInWithPassword.mockResolvedValue(wrongPassword)
    const { getByRole } = await change('1111111', 'better-password')
    await expect.element(getByRole('alert')).toHaveTextContent('ไม่ถูกต้อง')
    expect(auth.updateUser).not.toHaveBeenCalled()
  })

  it('refuses a short one', async () => {
    const { getByRole } = await change('1234567', 'short')
    await expect.element(getByRole('alert')).toHaveTextContent('อย่างน้อย 7')
    expect(auth.signInWithPassword).not.toHaveBeenCalled()
  })
})
