import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { type TurnStats } from '../data/stats'

/** What each turn cost and did. A turn's number goes to its last moment. */
export function TurnStatsTable({
  stats,
  current,
  onTurn,
}: {
  stats: TurnStats[]
  current: number
  onTurn: (turn: number) => void
}) {
  return (
    <div className='space-y-2'>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>เทิร์น</TableHead>
            <TableHead>ไลฟ์ เรา/คู่แข่ง</TableHead>
            <TableHead>มือ เรา/คู่แข่ง</TableHead>
            <TableHead>DON!! ที่ใช้</TableHead>
            <TableHead>ตี</TableHead>
            <TableHead>อีกฝั่งเคาน์เตอร์</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className='tabular-nums'>
          {stats.map((row) => (
            <TableRow
              key={row.turn}
              data-state={row.turn === current ? 'selected' : undefined}
            >
              <TableCell>
                <button
                  type='button'
                  className='rounded underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  onClick={() => onTurn(row.turn)}
                >
                  {row.turn} {row.owner === 'me' ? 'เรา' : 'คู่แข่ง'}
                </button>
              </TableCell>
              <TableCell>
                {row.life.me} / {row.life.foe}
              </TableCell>
              <TableCell>
                {row.hand.me} / {row.hand.foe}
              </TableCell>
              <TableCell>
                {row.donUsed} จาก {row.donTotal}
              </TableCell>
              <TableCell>{row.attacks}</TableCell>
              <TableCell>
                {row.counter > 0 ? `+${row.counter}` : '-'}
                {row.counterEvents > 0 && ` และอีเวนต์ ${row.counterEvents}`}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <p className='text-xs text-muted-foreground'>
        ไลฟ์ มือ และ DON!! นับตอนจบเทิร์น DON!!
        ที่คืนเข้าเด็คระหว่างเทิร์นไม่ถูกนับ
        ส่วนพลังจากอีเวนต์เคาน์เตอร์ให้ดูที่เอฟเฟกต์การ์ด
      </p>
    </div>
  )
}
