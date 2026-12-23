import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import { explainEffect, tagKind, type TagKind } from '../data/effect-thai'

/** Close to the colours that the printed cards use. */
const TAG_COLORS: Record<TagKind, string> = {
  timing: 'bg-[#0b6aa8] text-white',
  keyword: 'bg-[#c2510a] text-white',
  don: 'bg-black text-white ring-1 ring-white/30',
  counter: 'bg-[#c0202b] text-white',
  trigger: 'bg-[#f7d917] text-black',
}

/** The Thai effect with coloured tags, in the size and colour around it. */
export function EffectText({ effect }: { effect: string | null }) {
  const blocks = useMemo(() => explainEffect(effect ?? ''), [effect])
  if (effect === null) return <p>ยังไม่มีข้อความเอฟเฟกต์ของการ์ดนี้</p>
  if (blocks.length === 0) return <p>การ์ดนี้ไม่มีเอฟเฟกต์</p>

  return blocks.map((block, i) => (
    <div key={i}>
      {block.lines.map((line, j) => (
        <p key={j} className={cn(!line.translated && 'border-s-2 ps-2')}>
          {j === 0 &&
            block.tags.map((tag) => (
              <span
                key={tag}
                className={cn(
                  'me-1.5 inline-block rounded px-1.5 text-[0.9em] leading-normal font-semibold whitespace-nowrap',
                  TAG_COLORS[tagKind(tag)]
                )}
              >
                {tag}
              </span>
            ))}
          <span
            lang={line.translated ? undefined : 'en'}
            className={cn(!line.translated && 'opacity-75')}
          >
            {line.text}
          </span>
        </p>
      ))}
    </div>
  ))
}

export function EffectView({ effect }: { effect: string | null }) {
  const blocks = useMemo(() => explainEffect(effect ?? ''), [effect])
  const incomplete = blocks.some((block) =>
    block.lines.some((line) => !line.translated)
  )
  return (
    <div className='space-y-3 text-sm leading-relaxed'>
      <EffectText effect={effect} />
      {blocks.length > 0 && (
        <p className='text-xs text-muted-foreground'>
          {incomplete
            ? 'บรรทัดภาษาอังกฤษคือส่วนที่ระบบยังแปลไม่ได้ เขียนคำแปลของคุณเองได้ด้านล่าง'
            : 'สรุปอัตโนมัติ ใช้ข้อความบนการ์ดจริงเมื่อแข่งขัน'}
        </p>
      )}
    </div>
  )
}
