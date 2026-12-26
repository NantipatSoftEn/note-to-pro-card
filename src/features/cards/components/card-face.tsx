import { useState } from 'react'
import { cn } from '@/lib/utils'
import { type Card, colorHex, typeLabel } from '../data/card'
import { smallPicture } from '../data/picture'
import { thaiName, thaiTraits } from '../data/thai'
import { useCardPhoto } from '../lib/photos'

function colorBand(card: Card): string {
  const colors = card.colors.map((color) => colorHex[color])
  if (colors.length < 2) return colors[0] ?? '#8a8f98'
  const step = 100 / colors.length
  const stops = colors.map(
    (color, i) => `${color} ${i * step}% ${(i + 1) * step}%`
  )
  return `linear-gradient(90deg, ${stops.join(', ')})`
}

/** The user's own photo, the catalog picture, or an index card with numbers. */
export function CardFace({
  card,
  className,
  fullSize = false,
}: {
  card: Card
  className?: string
  fullSize?: boolean
}) {
  const photo = useCardPhoto(card.id)
  const [brokenUrls, setBrokenUrls] = useState<string[]>([])
  const pictureUrl = (fullSize && card.imageFullUrl) || card.imageUrl
  // A card added later may have no small picture yet, so the large one is next.
  const catalogUrl = [smallPicture(pictureUrl), pictureUrl].find(
    (url) => url && !brokenUrls.includes(url)
  )
  const frame = cn(
    'aspect-[63/88] w-full overflow-hidden rounded-lg border bg-card',
    className
  )

  if (photo) {
    return (
      <img
        src={photo}
        alt={`รูปการ์ด ${card.name}`}
        className={cn(frame, 'object-cover')}
      />
    )
  }

  // Wait until it is known that there is no photo (null, not undefined).
  if (photo === null && catalogUrl) {
    return (
      <img
        src={catalogUrl}
        alt={`รูปการ์ด ${card.name}`}
        loading='lazy'
        className={cn(frame, 'object-cover')}
        onError={() => setBrokenUrls((urls) => [...urls, catalogUrl])}
      />
    )
  }

  return (
    <div className={cn(frame, '@container flex flex-col text-start')}>
      <div className='h-2.5 shrink-0' style={{ background: colorBand(card) }} />
      <div className='flex items-start justify-between px-2.5 pt-2'>
        <div>
          <div className='text-xl leading-none font-bold tabular-nums'>
            {card.type === 'Leader' ? (card.life ?? '–') : (card.cost ?? '–')}
          </div>
          <div className='text-[10px] text-muted-foreground'>
            {card.type === 'Leader' ? 'ไลฟ์' : 'คอสต์'}
          </div>
        </div>
        {card.power !== null && (
          <div className='text-end'>
            <div className='text-sm leading-5 font-semibold tabular-nums'>
              {card.power}
            </div>
            <div className='text-[10px] text-muted-foreground'>พลัง</div>
          </div>
        )}
      </div>
      <div className='flex min-h-0 grow flex-col bg-[repeating-linear-gradient(transparent_0_19px,var(--border)_19px_20px)] px-2.5'>
        <div className='line-clamp-3 text-xs leading-5 font-semibold wrap-break-word @[8rem]:text-sm @[8rem]:leading-5'>
          {card.name}
        </div>
        <div className='line-clamp-1 text-[11px] leading-5 wrap-break-word @max-[8rem]:hidden'>
          {thaiName(card.name)}
        </div>
        <div className='line-clamp-2 text-[11px] leading-5 text-muted-foreground @max-[8rem]:hidden'>
          {thaiTraits(card.traits) ?? card.traits}
        </div>
      </div>
      <div className='flex justify-between px-2.5 py-1.5 text-[10px] whitespace-nowrap text-muted-foreground'>
        <span>{typeLabel[card.type]}</span>
        {card.counter !== null && (
          <span className='@max-[8rem]:hidden'>เคาน์เตอร์ +{card.counter}</span>
        )}
      </div>
    </div>
  )
}
