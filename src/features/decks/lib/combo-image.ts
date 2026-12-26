import { type Card } from '@/features/cards/data/card'
import { DON_RAYS } from '@/features/lethal/data/don-art'
import {
  boardColor,
  type Box,
  cardSize,
  type Combo,
  type ComboDon,
  DON_POWER,
  donBox,
  donSpots,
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
const PAPER_INK = '#1c1917'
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

function drawDon(context: CanvasRenderingContext2D, don: ComboDon, font: Font) {
  for (const spot of donSpots(don)) {
    context.save()
    context.translate(spot.x + spot.width / 2, spot.y + spot.height / 2)
    if (don.rested) context.rotate(Math.PI / 2)
    // The card is drawn 50 by 70, as on the page.
    const scale = Math.max(spot.width, spot.height) / 70
    context.scale(scale, scale)
    context.translate(-25, -35)
    context.fillStyle = '#ffffff'
    context.strokeStyle = '#d9a441'
    context.lineWidth = 1.5
    context.beginPath()
    context.roundRect(0.75, 0.75, 48.5, 68.5, 4)
    context.fill()
    context.stroke()
    context.fillStyle = 'rgb(17 17 17 / 0.55)'
    context.fill(new Path2D(DON_RAYS))
    context.fillStyle = '#ffffff'
    context.fillRect(3, 25, 44, 20)
    context.fillStyle = '#111111'
    context.font = `italic ${font(15, 700)}`
    context.textAlign = 'center'
    context.fillText('DON!!', 25, 40.5, 42)
    context.restore()
  }
  const { x, y, width, height } = donBox(don)
  const power = don.on ? `  +${don.count * DON_POWER}` : ''
  drawLabel(context, `×${don.count}${power}`, x + width / 2, y + height, {
    fill: INK,
    ink: '#ffffff',
    font: font(13, 700),
  })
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
  // The large ones first, so that boxes inside them stay visible.
  const frames = [...(combo.frames ?? [])].sort(
    (a, b) => b.width * b.height - a.width * a.height
  )
  const dons = combo.dons ?? []
  const boxes: Box[] = [...cards, ...notes, ...frames, ...dons.map(donBox)]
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

  for (const frame of frames) {
    const { paper, line } = boardColor(frame.color)
    context.beginPath()
    context.roundRect(frame.x, frame.y, frame.width, frame.height, 12)
    context.fillStyle = `${line}1f`
    context.fill()
    context.strokeStyle = line
    context.lineWidth = 2
    context.stroke()
    context.lineWidth = 1
    const name = frame.name.trim()
    if (!name) continue
    context.font = font(15, 700)
    const room = frame.width - 32
    const width = Math.min(context.measureText(name).width, room) + 16
    context.fillStyle = paper
    context.beginPath()
    context.roundRect(frame.x + 8, frame.y + 8, width, 26, 6)
    context.fill()
    context.fillStyle = PAPER_INK
    context.fillText(name, frame.x + 16, frame.y + 26, room)
  }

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

  for (const don of dons) drawDon(context, don, font)

  for (const note of notes) {
    context.fillStyle = boardColor(note.color).paper
    context.beginPath()
    context.roundRect(note.x, note.y, note.width, note.height, 8)
    context.fill()
    context.fillStyle = PAPER_INK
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
