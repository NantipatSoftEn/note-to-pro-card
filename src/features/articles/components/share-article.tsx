import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Copy, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { changeShare, startShare, stopShare } from '../articles-api'
import { shareKey, useShare } from '../use-articles'
import { ArticleStatus } from './article-status'

const SCOPES = [
  { value: 'first', label: 'แค่บทแรก', hint: 'เห็นสารบัญ แต่อ่านบทอื่นไม่ได้' },
  { value: 'whole', label: 'ทั้งเรื่อง', hint: 'อ่านได้ครบทุกบท' },
]

/** The owner's button for the link that people without an account can read. */
export function ShareArticle({ articleId }: { articleId: string }) {
  const [isOpen, setOpen] = useState(false)
  // What the link will open, chosen before there is one.
  const [draft, setDraft] = useState(false)
  const query = useShare(articleId, isOpen)
  const share = query.data
  const queryClient = useQueryClient()

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: shareKey(articleId) })
  const onError = () => toast.error('ทำไม่สำเร็จ ลองใหม่อีกครั้ง')
  const start = useMutation({
    mutationFn: () => startShare(articleId, draft),
    onSuccess: refresh,
    onError,
  })
  const change = useMutation({
    mutationFn: (whole: boolean) => changeShare(articleId, whole),
    onSuccess: refresh,
    onError,
  })
  const stop = useMutation({
    mutationFn: () => stopShare(articleId),
    onSuccess: async () => {
      setDraft(false)
      await refresh()
      toast.success('หยุดแชร์แล้ว ลิงก์เดิมใช้ไม่ได้อีก')
    },
    onError,
  })
  const isBusy = start.isPending || change.isPending || stop.isPending

  const link = share && `${window.location.origin}/share/${share.token}`
  const copy = async () => {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      toast.success('คัดลอกลิงก์บทความแล้ว')
    } catch {
      toast.error('คัดลอกลิงก์ไม่สำเร็จ')
    }
  }

  const whole = share
    ? change.isPending
      ? change.variables
      : share.whole
    : draft

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size='sm' variant='outline'>
          <Share2 /> แชร์
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader className='text-start'>
          <DialogTitle>แชร์บทความ</DialogTitle>
          <DialogDescription>
            คนที่มีลิงก์อ่านได้โดยไม่ต้องเข้าสู่ระบบ
          </DialogDescription>
        </DialogHeader>
        <ArticleStatus query={query} />
        {share !== undefined && (
          <>
            <RadioGroup
              aria-label='เปิดให้อ่าน'
              value={whole ? 'whole' : 'first'}
              disabled={isBusy}
              onValueChange={(value) => {
                if (share) change.mutate(value === 'whole')
                else setDraft(value === 'whole')
              }}
            >
              {SCOPES.map(({ value, label, hint }) => (
                <Label
                  key={value}
                  className='flex items-start gap-3 rounded-md border p-3 font-normal'
                >
                  <RadioGroupItem value={value} aria-label={label} />
                  <span className='space-y-1'>
                    <span className='block font-semibold'>{label}</span>
                    <span className='block text-muted-foreground'>{hint}</span>
                  </span>
                </Label>
              ))}
            </RadioGroup>
            {link ? (
              <>
                <div className='flex gap-2'>
                  <Input
                    readOnly
                    aria-label='ลิงก์บทความ'
                    value={link}
                    onFocus={(event) => event.target.select()}
                  />
                  <Button onClick={() => void copy()}>
                    <Copy /> คัดลอก
                  </Button>
                </div>
                <Button
                  variant='outline'
                  className='text-destructive'
                  disabled={isBusy}
                  onClick={() => stop.mutate()}
                >
                  หยุดแชร์
                </Button>
              </>
            ) : (
              <Button disabled={isBusy} onClick={() => start.mutate()}>
                สร้างลิงก์
              </Button>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
