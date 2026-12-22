import { useMemo } from 'react'
import { Badge } from '@/components/ui/badge'
import { explainEffect } from '../data/effect-thai'

export function EffectView({ effect }: { effect: string | null }) {
  const blocks = useMemo(() => explainEffect(effect ?? ''), [effect])
  if (effect === null)
    return (
      <p className='text-sm text-muted-foreground'>
        ยังไม่มีข้อความเอฟเฟกต์ของการ์ดนี้
      </p>
    )
  if (blocks.length === 0)
    return (
      <p className='text-sm text-muted-foreground'>การ์ดนี้ไม่มีเอฟเฟกต์</p>
    )

  const incomplete = blocks.some((block) =>
    block.lines.some((line) => !line.translated)
  )
  return (
    <div className='space-y-3'>
      {blocks.map((block, i) => (
        <div key={i} className='space-y-1'>
          {block.tags.length > 0 && (
            <div className='flex flex-wrap gap-1'>
              {block.tags.map((tag) => (
                <Badge key={tag} variant='secondary'>
                  {tag}
                </Badge>
              ))}
            </div>
          )}
          {block.lines.map((line, j) => (
            <p
              key={j}
              lang={line.translated ? undefined : 'en'}
              className={
                line.translated
                  ? 'text-sm leading-relaxed'
                  : 'border-s-2 ps-2 text-sm leading-relaxed text-muted-foreground'
              }
            >
              {line.text}
            </p>
          ))}
        </div>
      ))}
      <p className='text-xs text-muted-foreground'>
        {incomplete
          ? 'บรรทัดภาษาอังกฤษคือส่วนที่ระบบยังแปลไม่ได้ เขียนคำแปลของคุณเองได้ด้านล่าง'
          : 'สรุปอัตโนมัติ ใช้ข้อความบนการ์ดจริงเมื่อแข่งขัน'}
      </p>
    </div>
  )
}
