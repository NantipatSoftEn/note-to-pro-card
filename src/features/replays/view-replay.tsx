import { type ReactNode, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getRouteApi, Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Main } from '@/components/layout/main'
import { CardDataStatus } from '@/features/cards/components/page-header'
import { useCards } from '@/features/cards/data/use-cards'
import { CompareReplays, type Game } from './components/compare-replays'
import { MatchId } from './components/match-id'
import { EditNames } from './components/player-names'
import { ReplayViewer } from './components/replay-viewer'
import { ShareReplay } from './components/share-replay'
import { cardName } from './data/action-text'
import { type AiGame, type Notes } from './data/replay'
import {
  fetchReplay,
  fetchSharedReplay,
  type FullReplayRow,
  replayKey,
  REPLAYS_KEY,
  saveNotes,
  type SharedReplayRow,
  versus,
} from './replays-api'

const ownRoute = getRouteApi('/_authenticated/replays/$replayId')
const sharedRoute = getRouteApi('/_authenticated/replays/shared')

/** A replay of the user, with notes that they can change. */
export function ViewReplay() {
  const { replayId } = ownRoute.useParams()
  return <OwnReplay key={replayId} id={replayId} />
}

export function OwnReplay({ id }: { id: string }) {
  const query = useQuery({
    queryKey: replayKey(id),
    queryFn: () => fetchReplay(id),
    // Reading it again could undo a note that is still on its way.
    staleTime: Infinity,
  })
  const queryClient = useQueryClient()
  const save = useMutation({
    // One after the other, so that an older note never lands last.
    scope: { id: `replay-notes-${id}` },
    mutationFn: (notes: Notes) => saveNotes(id, notes),
    onError: () =>
      toast.error('บันทึกโน้ตไม่สำเร็จ แก้โน้ตแล้วออกจากช่องเพื่อลองใหม่'),
  })
  return (
    <ReplayPage
      query={query}
      actions={
        query.data && (
          <>
            <EditNames
              id={id}
              names={{ me: query.data.my_name, foe: query.data.foe_name }}
            />
            <ShareReplay id={id} token={query.data.share_token} />
          </>
        )
      }
      onNotes={(notes) => {
        queryClient.setQueryData<FullReplayRow | null>(
          replayKey(id),
          (row) => row && { ...row, notes }
        )
        save.mutate(notes)
      }}
    />
  )
}

/** A replay of another member, opened from a link. */
export function SharedReplay() {
  const { token = '' } = sharedRoute.useSearch()
  const query = useQuery({
    queryKey: [...REPLAYS_KEY, 'shared', token],
    queryFn: () => fetchSharedReplay(token),
    staleTime: Infinity,
  })
  return <ReplayPage query={query} />
}

function ReplayPage({
  query,
  actions,
  onNotes,
}: {
  query: {
    data: SharedReplayRow | null | undefined
    isPending: boolean
    isError: boolean
    refetch: () => unknown
  }
  actions?: ReactNode
  onNotes?: (notes: Notes) => void
}) {
  const cardData = useCards()
  const [view, setView] = useState('real')
  const row = query.data
  const ai = row?.data.ai
  const shown = view === 'ai' && ai ? ai.replay : row?.data
  const won =
    shown && shown.winner !== null ? shown.winner === shown.seat : null
  const name = cardName(cardData.byId)
  const about = (game: AiGame) => (
    <p className='w-full text-xs text-muted-foreground'>{game.about}</p>
  )
  const heading = (buttons?: ReactNode) => (
    <div className='flex flex-wrap items-center gap-2'>
      <Button asChild size='icon' variant='ghost'>
        <Link to='/replays' aria-label='รีเพลย์ทั้งหมด'>
          <ChevronLeft />
        </Link>
      </Button>
      <div className='min-w-48 flex-1'>
        <h1 className='leading-tight font-bold wrap-anywhere'>
          {row
            ? `${name(row.my_leader)} เจอ ${name(row.foe_leader)}`
            : 'รีเพลย์'}
          {view !== 'both' && won !== null && (won ? ' · ชนะ' : ' · แพ้')}
        </h1>
        {row && (
          <p className='text-sm wrap-anywhere text-muted-foreground'>
            {(row.my_name || row.foe_name) && `${versus(row)} · `}
            แมตช์ <MatchId id={row.match_id} />
          </p>
        )}
      </div>
      {ai && (
        <Tabs
          value={view}
          onValueChange={setView}
          // Beside a board there is no room for more in its row.
          className={view === 'both' ? undefined : 'w-full'}
        >
          <TabsList aria-label='เกมที่ดู'>
            <TabsTrigger value='real'>เกมจริง</TabsTrigger>
            <TabsTrigger value='ai'>AI เล่น</TabsTrigger>
            <TabsTrigger value='both'>แยกจอ</TabsTrigger>
          </TabsList>
        </Tabs>
      )}
      {ai && view === 'ai' && about(ai)}
      {buttons}
      {actions}
      {ai && view === 'both' && about(ai)}
    </div>
  )
  const real = (game: SharedReplayRow): Game => ({
    title: 'เกมจริง',
    replay: game.data,
    names: { me: game.my_name, foe: game.foe_name },
    notes: game.notes,
    onNotes,
  })
  const simulated = ({ replay, notes }: AiGame): Game => ({
    title: 'AI เล่น',
    replay,
    names: { me: 'AI', foe: 'AI' },
    notes,
  })
  const isReady = row && !cardData.isLoading
  return (
    <Main fluid className='space-y-3 py-3'>
      {!isReady && heading()}
      <CardDataStatus {...cardData} />
      {query.isPending && (
        <p role='status' className='text-sm text-muted-foreground'>
          กำลังโหลดรีเพลย์
        </p>
      )}
      {query.isError && (
        <div role='alert' className='flex items-center gap-3 text-sm'>
          โหลดรีเพลย์ไม่สำเร็จ
          <Button
            size='sm'
            variant='outline'
            onClick={() => void query.refetch()}
          >
            ลองใหม่
          </Button>
        </div>
      )}
      {row === null && <p>ไม่พบรีเพลย์นี้ อาจถูกลบหรือหยุดแชร์แล้ว</p>}
      {isReady &&
        (ai && view === 'both' ? (
          <CompareReplays
            games={[real(row), simulated(ai)]}
            cards={cardData.byId}
            heading={heading}
          />
        ) : (
          <ReplayViewer
            // Each game starts from its own beginning.
            key={view}
            {...(ai && view === 'ai' ? simulated(ai) : real(row))}
            cards={cardData.byId}
            heading={heading}
          />
        ))}
    </Main>
  )
}
