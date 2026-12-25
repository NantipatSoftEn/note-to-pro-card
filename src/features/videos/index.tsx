import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { useSession } from '@/features/account/session'
import { PageHeader } from '@/features/cards/components/page-header'
import { countTags } from './tags'
import { VideoForm } from './video-form'
import { deleteVideo, fetchVideos, type Video, VIDEOS_KEY } from './videos-api'
import { thumbnailUrl, watchUrl } from './youtube'

function VideoRow({
  video,
  onEdit,
  onDelete,
}: {
  video: Video
  /** Missing when the user may not do it. */
  onEdit?: () => void
  onDelete?: () => void
}) {
  return (
    <li className='relative flex gap-3 rounded-lg border p-3 hover:bg-accent/50 sm:gap-4'>
      <img
        src={thumbnailUrl(video.video_id)}
        alt=''
        loading='lazy'
        className='aspect-video w-32 shrink-0 self-start rounded-md bg-muted object-cover sm:w-52'
      />
      <div className='min-w-0 flex-1 space-y-1'>
        <h2 className='line-clamp-3 font-semibold wrap-anywhere sm:text-lg'>
          <a
            href={watchUrl(video.video_id)}
            target='_blank'
            rel='noreferrer'
            // The whole box opens the clip.
            className='after:absolute after:inset-0'
          >
            {video.title}
          </a>
        </h2>
        {video.channel && (
          <p className='text-sm wrap-anywhere text-muted-foreground'>
            {video.channel}
          </p>
        )}
        {video.note && (
          <p className='text-sm wrap-anywhere whitespace-pre-line'>
            {video.note}
          </p>
        )}
        {video.tags.length > 0 && (
          <ul aria-label='แท็ก' className='flex flex-wrap gap-1 pt-1'>
            {video.tags.map((tag) => (
              <li key={tag} className='max-w-full'>
                <Badge variant='secondary' className='max-w-full'>
                  <span className='truncate'>{tag}</span>
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
      {(onEdit || onDelete) && (
        <div className='relative flex shrink-0 flex-col gap-1 self-start sm:flex-row'>
          {onEdit && (
            <Button
              size='icon'
              variant='ghost'
              aria-label={`แก้ ${video.title}`}
              onClick={onEdit}
            >
              <Pencil />
            </Button>
          )}
          {onDelete && (
            <Button
              size='icon'
              variant='ghost'
              aria-label={`ลบ ${video.title}`}
              onClick={onDelete}
            >
              <Trash2 />
            </Button>
          )}
        </div>
      )}
    </li>
  )
}

export function Videos() {
  const { isOwner, userId } = useSession()
  const videos = useQuery({ queryKey: VIDEOS_KEY, queryFn: fetchVideos })
  const [search, setSearch] = useState('')
  const [pickedTag, setPickedTag] = useState<string | null>(null)
  const [form, setForm] = useState<'new' | Video | null>(null)
  const [leaving, setLeaving] = useState<Video | null>(null)
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: (video: Video) => deleteVideo(video.video_id),
    onSuccess: () => {
      toast.success('ลบคลิปแล้ว')
      return queryClient.invalidateQueries({ queryKey: VIDEOS_KEY })
    },
    onError: () => toast.error('ลบคลิปไม่สำเร็จ ลองใหม่อีกครั้ง'),
    onSettled: () => setLeaving(null),
  })

  const all = videos.data ?? []
  const tags = countTags(all)
  // The picked tag may be gone after an edit.
  const tag = pickedTag && tags.includes(pickedTag) ? pickedTag : null
  const words = search.trim().toLowerCase()
  const shown = all.filter(
    (video) =>
      (!tag || video.tags.includes(tag)) &&
      `${video.title} ${video.channel}`.toLowerCase().includes(words)
  )

  return (
    <>
      <PageHeader />
      <Main className='space-y-6'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>วิดีโอ</h1>
            <p className='text-sm text-muted-foreground'>
              คลิป YouTube ที่สมาชิกช่วยกันเก็บไว้
            </p>
          </div>
          <Button disabled={!videos.data} onClick={() => setForm('new')}>
            <Plus /> เพิ่มคลิป
          </Button>
        </div>
        {videos.isPending && (
          <p role='status' className='text-sm text-muted-foreground'>
            กำลังโหลดวิดีโอ
          </p>
        )}
        {videos.isError && (
          <div role='alert' className='flex items-center gap-3 text-sm'>
            โหลดวิดีโอไม่สำเร็จ
            <Button
              size='sm'
              variant='outline'
              onClick={() => void videos.refetch()}
            >
              ลองใหม่
            </Button>
          </div>
        )}
        {all.length > 0 && (
          <div className='space-y-3'>
            <Input
              type='search'
              aria-label='ค้นหาคลิป'
              placeholder='ค้นหาชื่อคลิปหรือช่อง'
              className='max-w-md'
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {tags.length > 0 && (
              <div
                role='group'
                aria-label='กรองตามแท็ก'
                className='flex flex-wrap gap-2'
              >
                {tags.map((name) => (
                  <Button
                    key={name}
                    size='sm'
                    variant={name === tag ? 'default' : 'outline'}
                    aria-pressed={name === tag}
                    className='max-w-full'
                    onClick={() => setPickedTag(name === tag ? null : name)}
                  >
                    <span className='truncate'>{name}</span>
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}
        {videos.data && shown.length === 0 && (
          <p className='py-12 text-center text-muted-foreground'>
            {all.length === 0
              ? 'ยังไม่มีคลิป กดเพิ่มคลิปเพื่อเริ่ม'
              : 'ไม่พบคลิปที่ตรงกับที่ค้นหา'}
          </p>
        )}
        <ul className='max-w-4xl space-y-3'>
          {shown.map((video) => {
            const isOwn = userId !== null && video.added_by === userId
            return (
              <VideoRow
                key={video.video_id}
                video={video}
                onEdit={isOwn ? () => setForm(video) : undefined}
                onDelete={
                  isOwn || isOwner ? () => setLeaving(video) : undefined
                }
              />
            )
          })}
        </ul>
      </Main>
      <Dialog
        open={form !== null}
        onOpenChange={(open) => !open && setForm(null)}
      >
        <DialogContent className='max-h-[90svh] overflow-y-auto'>
          <DialogHeader>
            <DialogTitle>
              {form === 'new' ? 'เพิ่มคลิป' : 'แก้คลิป'}
            </DialogTitle>
            <DialogDescription>
              สมาชิกทุกคนเห็นคลิป โน้ต และแท็กนี้
            </DialogDescription>
          </DialogHeader>
          {form && (
            <VideoForm
              video={form === 'new' ? undefined : form}
              videos={all}
              onDone={() => setForm(null)}
            />
          )}
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => !open && setLeaving(null)}
        title='ลบคลิปนี้?'
        desc={`"${leaving?.title ?? ''}" จะหายไปจากรายการของสมาชิกทุกคน`}
        cancelBtnText='ยกเลิก'
        confirmText='ลบคลิป'
        destructive
        isLoading={remove.isPending}
        handleConfirm={() => leaving && remove.mutate(leaving)}
      />
    </>
  )
}
