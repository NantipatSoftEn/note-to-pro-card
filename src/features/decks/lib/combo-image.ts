import { type Card } from '@/features/cards/data/card'
import {
  type Box,
  cardSize,
  type Combo,
  linkEnds,
  NOTE_WIDTH,
} from '../data/combos'
import {
  drawCard,
  type Font,
  INK,
  MUTED,
  pageFont,
  toPng,
  wrap,
} from './canvas'

const MARGIN = 40
const HEADER = 70
const LINE = 20
const KEY = '#f59e0b'
const FOE = '#dc2626'
/** Phones refuse to make very large pictures. */
const MAX_SIDE = 4096

function drawLabel(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  { fill, ink, font }: { fill: string; ink: string; font: string }
) {
  context.font = font
  const lines = wrap(context, text, 180)
  const width = Math.max(...lines.map((l) => context.measureText(l).width)) + 16
  const height = lines.length * 18 + 6
  context.fillStyle = fill
  context.beginPath()
  context.roundRect(x - width / 2, y - height / 2, width, height, 8)
  context.fill()
  context.fillStyle = ink
  context.textAlign = 'center'
  lines.forEach((line, i) =>
    context.fillText(line, x, y - height / 2 + 17 + i * 18)
  )
  context.textAlign = 'start'
}

function drawArrow(context: CanvasRenderingContext2D, from: Box, to: Box) {
  const [start, end] = linkEnds(from, to)
  const angle = Math.atan2(end.y - start.y, end.x - start.x)
  context.strokeStyle = INK
  context.fillStyle = INK
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(start.x, start.y)
  context.lineTo(end.x - 8 * Math.cos(angle), end.y - 8 * Math.sin(angle))
  context.stroke()
  context.beginPath()
  context.moveTo(end.x, end.y)
  for (const side of [-0.45, 0.45])
    context.lineTo(
      end.x - 13 * Math.cos(angle + side),
      end.y - 13 * Math.sin(angle + side)
    )
  context.fill()
  context.lineWidth = 1
  return { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 }
}

function noteLines(
  context: CanvasRenderingContext2D,
  text: string,
  font: Font
) {
  context.font = font(14)
  return wrap(context, text, NOTE_WIDTH - 24)
}

/** Draws the whole board on one picture, whatever part the screen shows. */
export async function drawComboImage(
  deckName: string,
  combo: Combo,
  byId: Map<string, Card>
): Promise<Blob> {
  const font = await pageFont()
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!

  const cards = combo.cards.map((item) => ({
    ...item,
    ...cardSize(item.key),
  }))
  const notes = combo.notes
    .filter((note) => note.text.trim())
    .map((note) => {
      const lines = noteLines(context, note.text.trim(), font)
      const height = lines.length * LINE + 24
      return { ...note, lines, width: NOTE_WIDTH, height }
    })
  const boxes: Box[] = [...cards, ...notes]
  const left = Math.min(...boxes.map((box) => box.x))
  const top = Math.min(...boxes.map((box) => box.y))
  const right = Math.max(...boxes.map((box) => box.x + box.width))
  const bottom = Math.max(...boxes.map((box) => box.y + box.height))
  const width = Math.max(right - left, 420) + MARGIN * 2
  const height = bottom - top + MARGIN * 2 + HEADER
  const scale = Math.min(2, MAX_SIDE / width, MAX_SIDE / height)
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  context.scale(scale, scale)

  context.fillStyle = '#f5f5f5'
  context.fillRect(0, 0, width, height)
  context.fillStyle = INK
  context.font = font(28, 700)
  context.fillText(combo.name, MARGIN, MARGIN + 22, width - MARGIN * 2)
  context.fillStyle = MUTED
  context.font = font(16)
  context.fillText(deckName, MARGIN, MARGIN + 48, width - MARGIN * 2)
  context.translate(MARGIN - left, MARGIN + HEADER - top)

  for (const card of cards) {
    await drawCard(
      context,
      { id: card.cardId, card: byId.get(card.cardId) },
      card,
      font
    )
    if (card.key || card.foe) {
      context.strokeStyle = card.foe ? FOE : KEY
      context.lineWidth = 4
      context.beginPath()
      context.roundRect(card.x, card.y, card.width, card.height, 10)
      context.stroke()
      context.lineWidth = 1
    }
    drawLabel(
      context,
      card.foe ? 'คู่แข่ง' : card.key ? '★ คีย์การ์ด' : 'การ์ดรอง',
      card.x + card.width / 2,
      card.y + card.height,
      card.foe
        ? { fill: FOE, ink: '#ffffff', font: font(13, 700) }
        : card.key
          ? { fill: KEY, ink: '#000000', font: font(13, 700) }
          : { fill: '#ffffff', ink: INK, font: font(13, 600) }
    )
  }

  const boxOf = new Map(cards.map((card) => [card.id, card]))
  const labels = combo.links.flatMap(({ from, to, text }) => {
    const [start, end] = [boxOf.get(from), boxOf.get(to)]
    return start && end ? [{ text, ...drawArrow(context, start, end) }] : []
  })

  for (const note of notes) {
    context.fillStyle = '#fef3c7'
    context.beginPath()
    context.roundRect(note.x, note.y, note.width, note.height, 8)
    context.fill()
    context.fillStyle = '#1c1917'
    context.font = font(14)
    note.lines.forEach((line, i) =>
      context.fillText(line, note.x + 12, note.y + 26 + i * LINE)
    )
  }
  // Last, so that no card or arrow covers them.
  for (const { text, x, y } of labels)
    if (text.trim())
      drawLabel(context, text.trim(), x, y, {
        fill: INK,
        ink: '#ffffff',
        font: font(13, 600),
      })

  return toPng(canvas)
}
