import { type Deck } from '@/stores/collection-store'
import { type Card, colorHex } from '@/features/cards/data/card'
import { idbGet } from '@/features/cards/lib/idb'
import { DECK_SIZE, deckRows, deckSize } from '../data/rules'

const WIDTH = 1200
const MARGIN = 40
const GAP = 14
const COLUMNS = 7
const HEADER = 90
const CARD_WIDTH = (WIDTH - MARGIN * 2 - GAP * (COLUMNS - 1)) / COLUMNS
const CARD_HEIGHT = (CARD_WIDTH * 88) / 63
const INK = '#171717'
const MUTED = '#636363'
const ACCENT = '#171717'

/** Breaks text at spaces so that each line fits the width. */
function wrap(
  context: CanvasRenderingContext2D,
  text: string,
  width: number
): string[] {
  const lines: string[] = []
  for (const word of text.split(' ')) {
    const last = lines[lines.length - 1]
    if (last && context.measureText(`${last} ${word}`).width <= width)
      lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not read the photo'))
    image.src = url
  })
}

async function drawCard(
  context: CanvasRenderingContext2D,
  { id, card, copies }: { id: string; card?: Card; copies?: number },
  x: number,
  y: number,
  font: (size: number, weight?: number) => string
) {
  context.save()
  context.beginPath()
  context.roundRect(x, y, CARD_WIDTH, CARD_HEIGHT, 10)
  context.clip()
  context.fillStyle = '#ffffff'
  context.fillRect(x, y, CARD_WIDTH, CARD_HEIGHT)

  const photo = await idbGet<string>('photos', id)
  if (photo) {
    // Fill the card and crop what does not fit, as the page does.
    const image = await loadImage(photo)
    const scale = Math.max(CARD_WIDTH / image.width, CARD_HEIGHT / image.height)
    const width = image.width * scale
    const height = image.height * scale
    context.drawImage(
      image,
      x + (CARD_WIDTH - width) / 2,
      y + (CARD_HEIGHT - height) / 2,
      width,
      height
    )
  } else {
    const colors = card?.colors.length ? card.colors : null
    const band = CARD_WIDTH / (colors?.length ?? 1)
    ;(colors ?? [null]).forEach((color, i) => {
      context.fillStyle = color ? colorHex[color] : MUTED
      context.fillRect(x + band * i, y, band, 12)
    })
    context.fillStyle = INK
    context.font = font(26, 700)
    const corner = card?.type === 'Leader' ? card.life : card?.cost
    context.fillText(String(corner ?? '–'), x + 12, y + 44)
    context.font = font(16, 600)
    wrap(context, card?.name ?? id, CARD_WIDTH - 24)
      .slice(0, 4)
      .forEach((line, i) => context.fillText(line, x + 12, y + 76 + i * 21))
    context.fillStyle = MUTED
    context.font = font(13)
    context.fillText(id, x + 12, y + CARD_HEIGHT - 14)
  }
  context.restore()

  context.strokeStyle = '#d4d4d4'
  context.beginPath()
  context.roundRect(x, y, CARD_WIDTH, CARD_HEIGHT, 10)
  context.stroke()

  if (copies) {
    context.fillStyle = ACCENT
    context.beginPath()
    context.roundRect(x + CARD_WIDTH - 50, y + CARD_HEIGHT - 40, 42, 32, 8)
    context.fill()
    context.fillStyle = '#ffffff'
    context.font = font(20, 700)
    context.textAlign = 'center'
    context.fillText(`×${copies}`, x + CARD_WIDTH - 29, y + CARD_HEIGHT - 17)
    context.textAlign = 'start'
  }
}

/** Draws the Leader and every card of the deck on one picture. */
export async function drawDeckImage(
  deck: Deck,
  byId: Map<string, Card>
): Promise<Blob> {
  await document.fonts.ready
  const family = getComputedStyle(document.body).fontFamily
  const font = (size: number, weight = 400) => `${weight} ${size}px ${family}`

  const cards: { id: string; card?: Card; copies?: number }[] = [
    ...(deck.leaderId
      ? [{ id: deck.leaderId, card: byId.get(deck.leaderId) }]
      : []),
    ...deckRows(deck, byId),
  ]
  const rows = Math.ceil(cards.length / COLUMNS)
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height =
    MARGIN * 2 + HEADER + rows * CARD_HEIGHT + Math.max(0, rows - 1) * GAP
  const context = canvas.getContext('2d')!
  context.fillStyle = '#f5f5f5'
  context.fillRect(0, 0, canvas.width, canvas.height)

  context.fillStyle = INK
  context.font = font(36, 700)
  context.fillText(deck.name, MARGIN, MARGIN + 32, WIDTH - MARGIN * 2)
  context.fillStyle = MUTED
  context.font = font(20)
  const leader = deck.leaderId
    ? (byId.get(deck.leaderId)?.name ?? deck.leaderId)
    : 'ยังไม่มีลีดเดอร์'
  context.fillText(
    `${leader} · ${deckSize(deck)}/${DECK_SIZE} ใบ`,
    MARGIN,
    MARGIN + 66
  )

  for (const [i, entry] of cards.entries()) {
    const x = MARGIN + (i % COLUMNS) * (CARD_WIDTH + GAP)
    const y = MARGIN + HEADER + Math.floor(i / COLUMNS) * (CARD_HEIGHT + GAP)
    await drawCard(context, entry, x, y, font)
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Could not make the image')),
      'image/png'
    )
  )
}
