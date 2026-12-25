import { type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@/styles/index.css'
import { beforeEach, expect, it, vi } from 'vitest'
import { render } from 'vitest-browser-react'
import { page, userEvent } from 'vitest/browser'
import { useSession } from '@/features/account/session'
import { Videos } from '.'
import {
  addVideo,
  deleteVideo,
  fetchVideos,
  saveVideo,
  type Video,
} from './videos-api'
import { fetchVideoInfo } from './youtube'

vi.mock('@/features/cards/components/page-header', () => ({
  PageHeader: () => null,
}))
vi.mock(import('./videos-api'), async (original) => ({
  ...(await original()),
  fetchVideos: vi.fn(),
  addVideo: vi.fn(),
  saveVideo: vi.fn(),
  deleteVideo: vi.fn(),
}))
vi.mock(import('./youtube'), async (original) => ({
  ...(await original()),
  thumbnailUrl: () => 'data:image/gif;base64,R0lGODlhAQABAAAAACw=',
  fetchVideoInfo: vi.fn(),
}))

const video = (letter: string, more: Partial<Video>): Video => ({
  video_id: letter.repeat(11),
  title: `คลิป ${letter}`,
  channel: 'ช่อง',
  note: '',
  tags: [],
  added_by: 'other',
  ...more,
})
const mine = video('a', { added_by: 'me', tags: ['Luffy'], note: 'ดีมาก' })
const theirs = video('b', { tags: ['สอนเล่น'] })

const show = (element: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      {element}
    </QueryClientProvider>
  )

beforeEach(async () => {
  vi.clearAllMocks()
  await page.viewport(1200, 1000)
  useSession.setState({ isOwner: false, userId: 'me' })
  vi.mocked(fetchVideos).mockResolvedValue([mine, theirs])
  vi.mocked(fetchVideoInfo).mockResolvedValue({
    title: 'ชื่อจาก YouTube',
    channel: 'ช่องใหม่',
  })
})

it('opens a clip on YouTube in a new tab', async () => {
  const { getByRole } = await show(<Videos />)
  const link = getByRole('link', { name: 'คลิป a' })
  await expect
    .element(link)
    .toHaveAttribute('href', 'https://www.youtube.com/watch?v=aaaaaaaaaaa')
  await expect.element(link).toHaveAttribute('target', '_blank')
})

it('narrows the list by tag and by name', async () => {
  const { getByRole, getByLabelText, getByText } = await show(<Videos />)
  await getByRole('button', { name: 'สอนเล่น' }).click()
  await expect
    .element(getByRole('link', { name: 'คลิป a' }))
    .not.toBeInTheDocument()
  await expect
    .element(getByRole('link', { name: 'คลิป b' }))
    .toBeInTheDocument()
  await getByLabelText('ค้นหาคลิป').fill('คลิป A')
  await expect
    .element(getByText('ไม่พบคลิปที่ตรงกับที่ค้นหา'))
    .toBeInTheDocument()
})

it('adds a clip with the name from YouTube', async () => {
  const { getByRole, getByLabelText } = await show(<Videos />)
  await getByRole('button', { name: 'เพิ่มคลิป' }).click()
  await getByLabelText('ลิงก์ YouTube').fill('https://youtu.be/ccccccccccc')
  await expect
    .element(getByLabelText('ชื่อคลิป'))
    .toHaveValue('ชื่อจาก YouTube')
  await getByLabelText('โน้ต (ไม่ใส่ก็ได้)').fill('ดูนาที 5')
  await userEvent.type(
    getByRole('textbox', { name: 'แท็ก' }),
    'luffy{Enter}ใหม่'
  )
  await getByRole('button', { name: 'บันทึก' }).click()
  await vi.waitFor(() =>
    expect(addVideo).toHaveBeenCalledWith({
      video_id: 'ccccccccccc',
      title: 'ชื่อจาก YouTube',
      channel: 'ช่องใหม่',
      note: 'ดูนาที 5',
      tags: ['Luffy', 'ใหม่'],
    })
  )
  await expect.element(getByRole('dialog')).not.toBeInTheDocument()
})

it('takes a typed name when YouTube gives none', async () => {
  vi.mocked(fetchVideoInfo).mockRejectedValue(new Error('404'))
  const { getByRole, getByLabelText, getByText } = await show(<Videos />)
  await getByRole('button', { name: 'เพิ่มคลิป' }).click()
  await getByLabelText('ลิงก์ YouTube').fill('https://youtu.be/ccccccccccc')
  await expect
    .element(getByText(/ดึงชื่อจาก YouTube ไม่ได้/))
    .toBeInTheDocument()
  await getByRole('button', { name: 'บันทึก' }).click()
  await expect.element(getByRole('alert')).toHaveTextContent('ใส่ชื่อคลิป')
  await getByLabelText('ชื่อคลิป').fill('พิมพ์เอง')
  await getByRole('button', { name: 'บันทึก' }).click()
  await vi.waitFor(() =>
    expect(vi.mocked(addVideo).mock.calls[0]?.[0].title).toBe('พิมพ์เอง')
  )
})

it('refuses a clip that is on the list, and a link that is no clip', async () => {
  const { getByRole, getByLabelText } = await show(<Videos />)
  await getByRole('button', { name: 'เพิ่มคลิป' }).click()
  await getByLabelText('ลิงก์ YouTube').fill('https://youtu.be/bbbbbbbbbbb')
  await expect
    .element(getByRole('alert'))
    .toHaveTextContent('คลิปนี้อยู่ในรายการแล้ว')
  await getByLabelText('ลิงก์ YouTube').fill('https://youtube.com/@someone')
  await getByRole('button', { name: 'บันทึก' }).click()
  await expect
    .element(getByRole('alert'))
    .toHaveTextContent('ใส่ลิงก์คลิป YouTube')
  expect(addVideo).not.toHaveBeenCalled()
})

it('lets members change only their own clips', async () => {
  const { getByRole, getByLabelText } = await show(<Videos />)
  await getByRole('button', { name: 'แก้ คลิป a' }).click()
  expect(getByLabelText('แก้ คลิป b').elements()).toEqual([])
  expect(getByLabelText('ลบ คลิป b').elements()).toEqual([])
  await getByLabelText('ชื่อคลิป').fill('ชื่อใหม่')
  await getByRole('button', { name: 'บันทึก' }).click()
  await vi.waitFor(() =>
    expect(saveVideo).toHaveBeenCalledWith('aaaaaaaaaaa', {
      title: 'ชื่อใหม่',
      note: 'ดีมาก',
      tags: ['Luffy'],
    })
  )
})

it('lets the owner remove any clip', async () => {
  useSession.setState({ isOwner: true })
  const { getByRole } = await show(<Videos />)
  await getByRole('button', { name: 'ลบ คลิป b' }).click()
  await getByRole('button', { name: 'ลบคลิป' }).click()
  await vi.waitFor(() =>
    expect(deleteVideo).toHaveBeenCalledWith(theirs.video_id)
  )
})
