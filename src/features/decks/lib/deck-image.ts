import { type Deck } from '@/stores/collection-store'
import { type Card } from '@/features/cards/data/card'
import { DECK_SIZE, deckRows, deckSize } from '../data/rules'
import { drawCard, INK, MUTED, pageFont, toPng } from './canvas'

const WIDTH = 1200
const MARGIN = 40
const GAP = 14
const COLUMNS = 7
const HEADER = 90
const CARD_WIDTH = (WIDTH - MARGIN * 2 - GAP * (COLUMNS - 1)) / COLUMNS
const CARD_HEIGHT = (CARD_WIDTH * 88) / 63
/** Draws the Leader and every card of the deck on one picture. */
export async function drawDeckImage(
  deck: Deck,
  byId: Map<string, Card>
): Promise<Blob> {
  const font = await pageFont()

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
    const box = { x, y, width: CARD_WIDTH, height: CARD_HEIGHT }
    await drawCard(context, entry, box, font)
    if (!entry.copies) continue
    context.fillStyle = INK
    context.beginPath()
    context.roundRect(x + CARD_WIDTH - 50, y + CARD_HEIGHT - 40, 42, 32, 8)
    context.fill()
    context.fillStyle = '#ffffff'
    context.font = font(20, 700)
    context.textAlign = 'center'
    context.fillText(
      `×${entry.copies}`,
      x + CARD_WIDTH - 29,
      y + CARD_HEIGHT - 17
    )
    context.textAlign = 'start'
  }

  return toPng(canvas)
}
