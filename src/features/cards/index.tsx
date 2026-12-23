import { useState } from 'react'
import { Main } from '@/components/layout/main'
import { AddCardDialog } from './components/add-card-dialog'
import { AddPhotosDialog } from './components/add-photos-dialog'
import { CardBrowser } from './components/card-browser'
import { CardSheet } from './components/card-sheet'
import { CardDataStatus, PageHeader } from './components/page-header'
import { type Card } from './data/card'
import { useCards } from './data/use-cards'

export function Cards() {
  const cardData = useCards()
  const [selected, setSelected] = useState<Card | null>(null)

  return (
    <>
      <PageHeader />
      <Main className='space-y-4'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h1 className='text-2xl font-bold tracking-tight'>คลังการ์ด</h1>
          <div className='flex flex-wrap gap-2'>
            <AddPhotosDialog byId={cardData.byId} />
            <AddCardDialog />
          </div>
        </div>
        <CardDataStatus {...cardData} />
        <CardBrowser showOverview cards={cardData.cards} onOpen={setSelected} />
        <footer className='border-t pt-4 text-xs leading-relaxed text-muted-foreground'>
          รูปการ์ดจาก oplaytcg.com เอฟเฟกต์จาก{' '}
          <a
            className='underline'
            href='https://optcgapi.com'
            target='_blank'
            rel='noreferrer'
          >
            optcgapi.com
          </a>{' '}
          เว็บนี้ทำโดยแฟนการ์ด ไม่เกี่ยวข้องกับ Bandai หรือผู้ถือลิขสิทธิ์ ONE
          PIECE
        </footer>
      </Main>
      <CardSheet card={selected} onClose={() => setSelected(null)} />
    </>
  )
}
