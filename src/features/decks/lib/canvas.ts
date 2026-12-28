import { type Card, colorHex } from '@/features/cards/data/card'
import { idbGet } from '@/features/cards/lib/idb'
import { type Box } from '../data/combos'

export const INK = '#171717'
export const MUTED = '#636363'

export type Font = (size: number, weight?: number) => string

/** The weights that the pictures use. Each one is a font file of its own. */
const WEIGHTS = [400, 600, 700]

/** The font of the page, once it is ready to draw with. */
export async function pageFont(): Promise<Font> {
  const family = getComputedStyle(document.body).fontFamily
  // A canvas does not wait for fonts, and the page may not have used them all.
  // Without a connection, the picture is drawn in the fallback font.
  await Promise.allSettled(
    WEIGHTS.map((weight) =>
      document.fonts.load(`${weight} 16px ${family}`, 'กA')
    )
  )
  return (size, weight = 400) => `${weight} ${size}px ${family}`
}

/** Breaks text between words, also Thai ones, so that lines fit the width. */
export function wrap(
  context: CanvasRenderingContext2D,
  text: string,
  width: number
): string[] {
  const words = new Intl.Segmenter('th', { granularity: 'word' })
  return text.split('\n').flatMap((paragraph) => {
    const lines = ['']
    for (const { segment } of words.segment(paragraph)) {
      const longer = lines[lines.length - 1] + segment
      if (context.measureText(longer.trimEnd()).width <= width)
        lines[lines.length - 1] = longer
      else lines.push(segment.trimStart())
    }
    return lines.map((line) => line.trimEnd())
  })
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    // Without permission from the picture's site, the canvas can't be saved.
    image.crossOrigin = 'anonymous'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not read the picture'))
    image.src = url
  })
}

/** The user's own photo, or the catalog picture if its site allows it. */
async function cardImage(id: string, card: Card | undefined) {
  const photo = await idbGet<string>('photos', id)
  if (photo) return loadImage(photo)
  return card?.imageUrl ? loadImage(card.imageUrl).catch(() => null) : null
}

/** Draws a card's picture, or an index card with its numbers and name. */
export async function drawCard(
  context: CanvasRenderingContext2D,
  { id, card }: { id: string; card?: Card },
  { x, y, width, height }: Box,
  font: Font
) {
  const image = await cardImage(id, card)
  context.save()
  context.beginPath()
  context.roundRect(x, y, width, height, 10)
  context.clip()
  context.fillStyle = '#ffffff'
  context.fillRect(x, y, width, height)

  if (image) {
    // Fill the card and crop what does not fit, as the page does.
    const scale = Math.max(width / image.width, height / image.height)
    const w = image.width * scale
    const h = image.height * scale
    context.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h)
  } else {
    const colors = card?.colors.length ? card.colors : null
    const band = width / (colors?.length ?? 1)
    ;(colors ?? [null]).forEach((color, i) => {
      context.fillStyle = color ? colorHex[color] : MUTED
      context.fillRect(x + band * i, y, band, 12)
    })
    context.fillStyle = INK
    context.font = font(26, 700)
    const corner = card?.type === 'Leader' ? card.life : card?.cost
    context.fillText(String(corner ?? '–'), x + 12, y + 44)
    context.font = font(16, 600)
    wrap(context, card?.name ?? id, width - 24)
      .slice(0, 4)
      .forEach((line, i) => context.fillText(line, x + 12, y + 76 + i * 21))
    context.fillStyle = MUTED
    context.font = font(13)
    context.fillText(id, x + 12, y + height - 14)
  }
  context.restore()

  context.strokeStyle = '#d4d4d4'
  context.beginPath()
  context.roundRect(x, y, width, height, 10)
  context.stroke()
}

export function toPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Could not make the image')),
      'image/png'
    )
  )
}
