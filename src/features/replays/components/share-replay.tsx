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
import { type FullReplayRow, replayKey, setShared } from '../replays-api'

/** The link with which other members can see a replay and its notes. */
export function ShareReplay({
  id,
  token,
}: {
  id: string
  token: string | null
}) {
  const queryClient = useQueryClient()
  const change = useMutation({
    mutationFn: (isShared: boolean) => setShared(id, isShared),
    onSuccess: (share_token) =>
      queryClient.setQueryData<FullReplayRow | null>(
        replayKey(id),
        (row) => row && { ...row, share_token }
      ),
    onError: () => toast.error('ทำไม่สำเร็จ ลองใหม่อีกครั้ง'),
  })
  const link = `${window.location.origin}/replays/shared?token=${token ?? ''}`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      toast.success('คัดลอกลิงก์แล้ว')
    } catch {
      toast.error('คัดลอกลิงก์ไม่สำเร็จ')
    }
  }
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size='sm' variant='outline'>
          <Share2 /> แชร์
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>แชร์รีเพลย์</DialogTitle>
          <DialogDescription>
            สมาชิกที่มีลิงก์ดูเกม โน้ต ชื่อผู้เล่นทั้งสอง และเลขแมตช์ได้
            แต่แก้ไม่ได้
          </DialogDescription>
        </DialogHeader>
        {token ? (
          <>
            <div className='flex gap-2'>
              <Input readOnly aria-label='ลิงก์รีเพลย์' value={link} />
              <Button onClick={() => void copy()}>
                <Copy /> คัดลอก
              </Button>
            </div>
            <Button
              variant='outline'
              disabled={change.isPending}
              onClick={() => change.mutate(false)}
            >
              หยุดแชร์
            </Button>
          </>
        ) : (
          <Button
            disabled={change.isPending}
            onClick={() => change.mutate(true)}
          >
            สร้างลิงก์
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}
