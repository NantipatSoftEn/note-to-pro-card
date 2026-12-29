import { type ComponentProps } from 'react'
import { PanelRightClose, PanelRightOpen } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { type Notes } from '../data/replay'
import { TurnActions } from './turn-actions'
import { TurnNote } from './turn-note'
import { TurnStatsTable } from './turn-stats'

const FILL = 'min-h-0 overflow-y-auto'

/** What there is to read about a turn, one tab at a time. */
export function Details({
  actions,
  stats,
  notes,
  onNotes,
  onWrite,
  onHide,
  className,
}: {
  actions: ComponentProps<typeof TurnActions>
  stats: ComponentProps<typeof TurnStatsTable>
  notes: Notes
  /** Missing when the notes can't be changed. */
  onNotes?: (notes: Notes) => void
  onWrite: () => void
  /** Missing when something else hides it. */
  onHide?: () => void
  className?: string
}) {
  const { turn } = actions
  return (
    <Tabs
      defaultValue='actions'
      className={cn(
        'flex h-96 flex-col gap-0 overflow-hidden rounded-xl border',
        className
      )}
    >
      <div className='flex items-center gap-1 border-b p-1.5'>
        <TabsList className='flex-1'>
          <TabsTrigger value='actions'>การเล่น</TabsTrigger>
          <TabsTrigger value='notes'>โน้ต</TabsTrigger>
          <TabsTrigger value='stats'>สถิติ</TabsTrigger>
        </TabsList>
        {onHide && (
          <Button
            size='icon'
            variant='ghost'
            aria-label='ซ่อนรายละเอียด'
            title='ซ่อนรายละเอียด'
            onClick={onHide}
          >
            <PanelRightClose />
          </Button>
        )}
      </div>
      <TabsContent value='actions' className='flex min-h-0 flex-col'>
        <TurnActions {...actions} />
      </TabsContent>
      <TabsContent value='notes' className={cn(FILL, 'p-3')}>
        <TurnNote
          key={turn}
          turn={turn}
          notes={notes}
          onNotes={onNotes}
          // The next turn would take the field away.
          onWrite={onWrite}
        />
      </TabsContent>
      <TabsContent value='stats' className={cn(FILL, 'p-2')}>
        <TurnStatsTable {...stats} />
      </TabsContent>
    </Tabs>
  )
}

export function ShowDetails({ onShow }: { onShow: () => void }) {
  return (
    <Button
      size='icon'
      variant='outline'
      aria-label='แสดงรายละเอียด'
      title='แสดงรายละเอียด'
      onClick={onShow}
    >
      <PanelRightOpen />
    </Button>
  )
}
