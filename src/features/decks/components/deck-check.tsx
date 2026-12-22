import { CircleCheck, CircleX, TriangleAlert } from 'lucide-react'
import { type Deck } from '@/stores/collection-store'
import { type Card } from '@/features/cards/data/card'
import { BAN_LIST, checkDeck } from '../data/rules'

export function DeckCheck({
  deck,
  byId,
}: {
  deck: Pick<Deck, 'leaderId' | 'cards'>
  byId: Map<string, Card>
}) {
  const issues = checkDeck(deck, byId)
  return (
    <section className='space-y-2 text-sm'>
      <h2 className='font-medium'>ตรวจกติกา</h2>
      {!issues.some((issue) => issue.level === 'error') && (
        <p className='flex gap-2'>
          <CircleCheck className='mt-0.5 size-4 shrink-0 text-primary' />
          ผ่านทุกข้อที่เว็บตรวจได้
        </p>
      )}
      <ul className='space-y-1'>
        {issues.map((issue) => (
          <li key={issue.text} className='flex gap-2'>
            {issue.level === 'error' ? (
              <CircleX className='mt-0.5 size-4 shrink-0 text-destructive' />
            ) : (
              <TriangleAlert className='mt-0.5 size-4 shrink-0 text-muted-foreground' />
            )}
            {issue.text}
          </li>
        ))}
      </ul>
      <p className='text-xs text-muted-foreground'>
        ใช้{' '}
        <a
          className='underline'
          href={BAN_LIST.url}
          target='_blank'
          rel='noreferrer'
        >
          รายการแบน
        </a>{' '}
        ณ {BAN_LIST.effective} และยังไม่ตรวจบล็อกของฟอร์แมต Standard
      </p>
    </section>
  )
}
