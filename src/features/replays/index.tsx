import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { Plus, Trash2 } from 'lucide-react'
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
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Main } from '@/components/layout/main'
import { CardFace } from '@/features/cards/components/card-face'
import {
  CardDataStatus,
  PageHeader,
} from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { MatchId } from './components/match-id'
import { cardName } from './data/action-text'
import { ImportReplay } from './import-replay'
import {
  deleteReplay,
  fetchReplays,
  type ReplayRow,
  REPLAYS_KEY,
  versus,
} from './replays-api'

const day = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' })

/** The user's games from oplaytcg.com. */
export function Replays() {
  const cardData = useCards()
  const replays = useQuery({ queryKey: REPLAYS_KEY, queryFn: fetchReplays })
  const [isImporting, setImporting] = useState(false)
  const [leaving, setLeaving] = useState<ReplayRow | null>(null)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: deleteReplay,
    onSuccess: () => {
      toast.success('ลบรีเพลย์แล้ว')
      return queryClient.invalidateQueries({ queryKey: REPLAYS_KEY })
    },
    onError: () => toast.error('ลบรีเพลย์ไม่สำเร็จ ลองใหม่อีกครั้ง'),
    onSettled: () => setLeaving(null),
  })
  const name = cardName(cardData.byId)
  const title = (row: ReplayRow) =>
    `${name(row.my_leader)} เจอ ${name(row.foe_leader)}`
  const leader = (code: string) => {
    const card = cardData.byId.get(code)
    return (
      <div className='w-14 shrink-0'>
        {card ? (
          <CardFace card={card} />
        ) : (
          <div className='aspect-[63/88] rounded-lg border border-dashed' />
        )}
      </div>
    )
  }

  return (
    <>
      <PageHeader />
      <Main className='space-y-4'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <div>
            <h1 className='text-2xl font-bold tracking-tight'>รีเพลย์</h1>
            <p className='text-sm text-muted-foreground'>
              ดูเกมจาก oplaytcg.com ทีละจังหวะ จดโน้ต และดูสถิติ
              เห็นแค่คุณจนกว่าจะแชร์
            </p>
          </div>
          <Button onClick={() => setImporting(true)}>
            <Plus /> นำเข้ารีเพลย์
          </Button>
        </div>
        <CardDataStatus {...cardData} />
        {replays.isPending && (
          <p role='status' className='text-sm text-muted-foreground'>
            กำลังโหลดรีเพลย์
          </p>
        )}
        {replays.isError && (
          <div role='alert' className='flex items-center gap-3 text-sm'>
            โหลดรีเพลย์ไม่สำเร็จ
            <Button
              size='sm'
              variant='outline'
              onClick={() => void replays.refetch()}
            >
              ลองใหม่
            </Button>
          </div>
        )}
        {replays.data?.length === 0 && (
          <p className='py-12 text-center text-muted-foreground'>
            ยังไม่มีรีเพลย์ กดนำเข้ารีเพลย์เพื่อเริ่ม
          </p>
        )}
        <ul className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {replays.data?.map((row) => (
            <li
              key={row.id}
              className='relative flex gap-3 rounded-lg border p-3 hover:bg-accent/50'
            >
              {leader(row.my_leader)}
              {leader(row.foe_leader)}
              <div className='min-w-0 flex-1 space-y-1'>
                <h2 className='font-semibold wrap-anywhere'>
                  <Link
                    to='/replays/$replayId'
                    params={{ replayId: row.id }}
                    // The whole box opens the replay.
                    className='after:absolute after:inset-0'
                  >
                    {title(row)}
                  </Link>
                </h2>
                {row.won !== null && (
                  <Badge variant={row.won ? 'default' : 'secondary'}>
                    {row.won ? 'ชนะ' : 'แพ้'}
                  </Badge>
                )}
                {(row.my_name || row.foe_name) && (
                  <p className='text-sm wrap-anywhere'>{versus(row)}</p>
                )}
                <p className='text-sm wrap-anywhere text-muted-foreground'>
                  {row.turns} เทิร์น
                  {' · '}
                  <MatchId id={row.match_id} />
                </p>
                <p className='text-xs text-muted-foreground'>
                  นำเข้า {day.format(new Date(row.created_at))}
                </p>
              </div>
              <Button
                size='icon'
                variant='ghost'
                className='relative shrink-0'
                aria-label={`ลบ ${title(row)}`}
                onClick={() => setLeaving(row)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      </Main>
      <Dialog open={isImporting} onOpenChange={setImporting}>
        <DialogContent className='max-h-[90svh] overflow-y-auto'>
          <DialogHeader>
            <DialogTitle>นำเข้ารีเพลย์</DialogTitle>
            <DialogDescription>
              ใช้ไฟล์ที่บันทึกจาก Chrome ตอนดูรีเพลย์ของคุณ
            </DialogDescription>
          </DialogHeader>
          <ImportReplay
            cards={cardData.byId}
            onDone={(replayId) =>
              void navigate({ to: '/replays/$replayId', params: { replayId } })
            }
          />
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={leaving !== null}
        onOpenChange={(open) => !open && setLeaving(null)}
        title='ลบรีเพลย์นี้?'
        desc='รีเพลย์และโน้ตในเกมนี้จะหายไป และลิงก์ที่แชร์ไว้จะใช้ไม่ได้'
        cancelBtnText='ยกเลิก'
        confirmText='ลบรีเพลย์'
        destructive
        isLoading={remove.isPending}
        handleConfirm={() => leaving && remove.mutate(leaving.id)}
      />
    </>
  )
}
