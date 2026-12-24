import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { userEvent } from 'vitest/browser'
import { useSession } from '@/features/account/session'
import { Members } from '.'
import {
  addMember,
  EmailTakenError,
  fetchMembers,
  removeMember,
  resetPassword,
} from './members-api'

vi.mock('@/features/cards/components/page-header', () => ({
  PageHeader: () => null,
}))
vi.mock(import('./members-api'), async (original) => ({
  ...(await original()),
  fetchMembers: vi.fn(),
  addMember: vi.fn(),
  removeMember: vi.fn(),
  resetPassword: vi.fn(),
}))

const page = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Members />
    </QueryClientProvider>
  )

describe('Members', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(fetchMembers).mockResolvedValue([
      { email: 'owner@example.com', added_at: '2026-12-01', is_owner: true },
      { email: 'friend@example.com', added_at: '2026-12-02', is_owner: false },
    ])
    useSession.setState({ isOwner: true })
  })

  it('adds an address in lower case and refuses one that is listed', async () => {
    const { getByRole, getByText } = await page()
    await expect.element(getByText('friend@example.com')).toBeInTheDocument()
    const input = getByRole('textbox')
    const submit = getByRole('button', { name: 'เพิ่มอีเมล' })

    await userEvent.fill(input, 'Friend@example.com')
    await userEvent.click(submit)
    await expect.element(getByRole('alert')).toHaveTextContent('อยู่ในรายชื่อ')
    expect(addMember).not.toHaveBeenCalled()

    await userEvent.fill(input, 'New@example.com')
    await userEvent.click(submit)
    await expect.element(input).toHaveValue('')
    expect(vi.mocked(addMember).mock.calls[0][0]).toBe('new@example.com')
  })

  it('says so when the address has an account in the other app', async () => {
    vi.mocked(addMember).mockRejectedValue(new EmailTakenError())
    const { getByRole } = await page()
    await userEvent.fill(getByRole('textbox'), 'taken@example.com')
    await userEvent.click(getByRole('button', { name: 'เพิ่มอีเมล' }))
    await expect.element(getByRole('alert')).toHaveTextContent('ใช้อีเมลอื่น')
  })

  it('resets the password of a member after a confirmation', async () => {
    const { getByRole } = await page()
    await userEvent.click(
      getByRole('button', { name: 'รีเซ็ตรหัสผ่านของ friend@example.com' })
    )
    expect(resetPassword).not.toHaveBeenCalled()
    await userEvent.click(getByRole('button', { name: 'รีเซ็ต', exact: true }))
    await vi.waitFor(() =>
      expect(vi.mocked(resetPassword).mock.calls[0][0]).toBe(
        'friend@example.com'
      )
    )
  })

  it('removes a member after a confirmation, but never the owner', async () => {
    const { getByRole } = await page()
    await userEvent.click(
      getByRole('button', { name: 'ลบ friend@example.com' })
    )
    expect(removeMember).not.toHaveBeenCalled()
    await userEvent.click(getByRole('button', { name: 'ลบอีเมล' }))
    await vi.waitFor(() =>
      expect(vi.mocked(removeMember).mock.calls[0][0]).toBe(
        'friend@example.com'
      )
    )
    expect(
      getByRole('button', { name: /owner@example.com/ }).elements()
    ).toHaveLength(0)
  })

  it('shows and loads nothing for other members', async () => {
    useSession.setState({ isOwner: false })
    const { getByText } = await page()
    await expect.element(getByText(/เฉพาะเจ้าของเว็บ/)).toBeInTheDocument()
    expect(fetchMembers).not.toHaveBeenCalled()
  })
})
