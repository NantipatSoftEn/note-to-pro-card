import { type FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { TagInput } from './tag-input'
import { addTags, countTags } from './tags'
import {
  addVideo,
  DuplicateVideoError,
  saveVideo,
  type Video,
  VIDEOS_KEY,
} from './videos-api'
import { fetchVideoInfo, thumbnailUrl, toVideoId } from './youtube'

const DUPLICATE = 'คลิปนี้อยู่ในรายการแล้ว'

/** Adds a clip, or edits the given one. */
export function VideoForm({
  video,
  videos,
  onDone,
}: {
  video?: Video
  videos: Video[]
  onDone: () => void
}) {
  const [link, setLink] = useState('')
  /** Null until the user changes the name that YouTube gave. */
  const [ownTitle, setOwnTitle] = useState(video?.title ?? null)
  const [note, setNote] = useState(video?.note ?? '')
  const [tags, setTags] = useState(video?.tags ?? [])
  const [tagText, setTagText] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const id = video?.video_id ?? toVideoId(link)
  const isDuplicate =
    !video && videos.some((existing) => existing.video_id === id)
  const info = useQuery({
    queryKey: ['youtube', id],
    queryFn: () => fetchVideoInfo(id ?? ''),
    enabled: !video && id !== null && !isDuplicate,
    staleTime: Infinity,
    retry: false,
  })
  const title = ownTitle ?? info.data?.title ?? ''
  const used = countTags(videos)

  const save = useMutation({
    mutationFn: async (videoId: string) => {
      const details = {
        title: title.trim(),
        note: note.trim(),
        // A tag typed without Enter counts too.
        tags: addTags(tags, tagText, used),
      }
      if (video) return saveVideo(videoId, details)
      const channel = info.data?.channel ?? ''
      return addVideo({ ...details, video_id: videoId, channel })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: VIDEOS_KEY })
      toast.success(video ? 'บันทึกแล้ว' : 'เพิ่มคลิปแล้ว')
      onDone()
    },
    onError: (error) =>
      setProblem(
        error instanceof DuplicateVideoError
          ? DUPLICATE
          : 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง'
      ),
  })

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!id)
      return setProblem('ใส่ลิงก์คลิป YouTube เช่น https://youtu.be/... ')
    if (isDuplicate) return setProblem(DUPLICATE)
    if (!title.trim()) return setProblem('ใส่ชื่อคลิป')
    setProblem(null)
    save.mutate(id)
  }
  const shownProblem = isDuplicate ? DUPLICATE : problem

  return (
    <form noValidate className='space-y-4' onSubmit={submit}>
      {!video && (
        <div className='space-y-2'>
          <Label htmlFor='video-link'>ลิงก์ YouTube</Label>
          <Input
            id='video-link'
            type='url'
            autoComplete='off'
            placeholder='https://www.youtube.com/watch?v=...'
            value={link}
            onChange={(event) => {
              setLink(event.target.value)
              setProblem(null)
            }}
          />
        </div>
      )}
      {id && !isDuplicate && (
        <img
          src={thumbnailUrl(id)}
          alt='ภาพปกของคลิป'
          className='aspect-video w-48 rounded-md border bg-muted object-cover'
        />
      )}
      <div className='space-y-2'>
        <Label htmlFor='video-title'>ชื่อคลิป</Label>
        <Input
          id='video-title'
          autoComplete='off'
          maxLength={200}
          placeholder={info.isFetching ? 'กำลังดึงชื่อจาก YouTube' : undefined}
          value={title}
          onChange={(event) => {
            setOwnTitle(event.target.value)
            setProblem(null)
          }}
        />
        {info.isError && (
          <p role='status' className='text-sm text-muted-foreground'>
            ดึงชื่อจาก YouTube ไม่ได้ ตรวจลิงก์อีกครั้ง หรือพิมพ์ชื่อเอง
          </p>
        )}
      </div>
      <div className='space-y-2'>
        <Label htmlFor='video-note'>โน้ต (ไม่ใส่ก็ได้)</Label>
        <Textarea
          id='video-note'
          rows={2}
          maxLength={500}
          placeholder='คลิปนี้ดีตรงไหน'
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>
      <TagInput
        tags={tags}
        text={tagText}
        used={used}
        onChange={(nextTags, nextText) => {
          setTags(nextTags)
          setTagText(nextText)
        }}
      />
      {shownProblem && (
        <p role='alert' className='text-sm text-destructive'>
          {shownProblem}
        </p>
      )}
      <div className='flex justify-end gap-2'>
        <Button type='button' variant='outline' onClick={onDone}>
          ยกเลิก
        </Button>
        <Button type='submit' disabled={save.isPending || isDuplicate}>
          {save.isPending ? 'กำลังบันทึก' : 'บันทึก'}
        </Button>
      </div>
    </form>
  )
}
