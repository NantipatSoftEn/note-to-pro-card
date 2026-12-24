import {
  createContext,
  type ReactNode,
  useContext,
  useMemo,
  useState,
} from 'react'
import {
  Background,
  type Connection,
  Controls,
  type Edge,
  EdgeLabelRenderer,
  type EdgeProps,
  Handle,
  MarkerType,
  type Node,
  type NodeProps,
  Position,
  ReactFlow,
  useInternalNode,
  useReactFlow,
} from '@xyflow/react'
import '@xyflow/react/base.css'
import { ArrowRight, GripHorizontal, Info, Star, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CardFace } from '@/features/cards/components/card-face'
import { type Card } from '@/features/cards/data/card'
import {
  addCard,
  addLink,
  cardSize,
  type Combo,
  type ComboCard,
  type ComboLink,
  type ComboNote,
  linkEnds,
  NOTE_WIDTH,
  removeItems,
  updateItem,
} from '../data/combos'
import { CARD_DRAG, FOE_DRAG } from './combo-tray'

type CardNode = Node<{ item: ComboCard }, 'card'>
type NoteNode = Node<{ item: ComboNote }, 'note'>
type BoardNode = CardNode | NoteNode
type LinkEdge = Edge<{ item: ComboLink }, 'link'>

type BoardActions = {
  byId: Map<string, Card>
  inDeck: (cardId: string, foe?: boolean) => boolean
  onChange: (change: (combo: Combo) => Combo) => void
  onOpen: (card: Card) => void
  select: (id: string) => void
}
const BoardContext = createContext<BoardActions | null>(null)
const useBoard = () => useContext(BoardContext)!

const round =
  'nodrag nopan absolute z-10 grid size-7 place-items-center rounded-full bg-black/70 text-white ring-1 ring-white/40 outline-none focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4'
/** Shown under the mouse, on focus or when selected with a tap. */
const onHover = (selected: boolean) =>
  cn(
    'transition-opacity',
    !selected &&
      'pointer-events-none opacity-0 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100'
  )

function CardOnBoard({ data: { item }, selected }: NodeProps<CardNode>) {
  const { byId, inDeck, onChange, onOpen } = useBoard()
  const card = byId.get(item.cardId)
  const name = card?.name ?? item.cardId
  const missing = !inDeck(item.cardId, item.foe)
  const role = item.foe ? 'คู่แข่ง' : item.key ? 'คีย์การ์ด' : 'การ์ดรอง'
  return (
    <div
      role='group'
      aria-label={`${name} ${role}`}
      style={cardSize(item.key)}
      className={cn(
        'group relative rounded-lg shadow-md',
        item.key && 'ring-4 ring-amber-500',
        item.foe && 'ring-3 ring-red-600',
        selected && 'outline-2 outline-offset-4 outline-primary'
      )}
    >
      {card ? (
        <CardFace
          card={card}
          className={cn(
            'pointer-events-none aspect-auto h-full',
            missing && 'opacity-50 grayscale'
          )}
        />
      ) : (
        <div className='grid h-full place-items-center rounded-lg border border-dashed bg-card text-xs'>
          {item.cardId}
        </div>
      )}
      {missing && (
        <span className='absolute inset-x-1 top-1/2 -translate-y-1/2 rounded bg-destructive px-1 py-0.5 text-center text-[11px] font-semibold text-white dark:text-black'>
          ไม่อยู่ในเด็คแล้ว
        </span>
      )}
      <span
        className={cn(
          'pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap shadow',
          item.foe
            ? 'bg-red-600 text-white'
            : item.key
              ? 'bg-amber-500 text-black'
              : 'border bg-card'
        )}
      >
        {role}
      </span>
      {!item.foe && (
        <button
          type='button'
          aria-pressed={item.key}
          aria-label={`คีย์การ์ด ${name}`}
          title={item.key ? 'เปลี่ยนเป็นการ์ดรอง' : 'ตั้งเป็นคีย์การ์ด'}
          className={cn(
            round,
            '-start-2 -top-2',
            item.key && 'bg-amber-500 text-black'
          )}
          onClick={() =>
            onChange((combo) => updateItem(combo, item.id, { key: !item.key }))
          }
        >
          <Star className={cn(item.key && 'fill-current')} />
        </button>
      )}
      <button
        type='button'
        aria-label={`เอา ${name} ออกจากบอร์ด`}
        className={cn(round, '-end-2 -top-2', onHover(selected))}
        onClick={() => onChange((combo) => removeItems(combo, [item.id]))}
      >
        <X />
      </button>
      {card && (
        <button
          type='button'
          aria-label={`ดูรายละเอียด ${name}`}
          className={cn(round, 'start-1 bottom-4', onHover(selected))}
          onClick={() => onOpen(card)}
        >
          <Info />
        </button>
      )}
      {/* Covers the card, and takes the mouse only while an arrow is drawn. */}
      <Handle
        type='target'
        position={Position.Left}
        isConnectableStart={false}
        className='inset-0 z-20 size-full transform-none rounded-lg bg-transparent [&.connectingto]:bg-primary/25'
      />
      <Handle
        type='source'
        position={Position.Right}
        isConnectableEnd={false}
        title='ลากไปหาการ์ดอีกใบเพื่อโยงเส้น'
        aria-label={`โยงเส้นจาก ${name}`}
        className='z-30 grid size-8 place-items-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow [&.clickconnecting]:ring-4 [&.clickconnecting]:ring-ring'
      >
        <ArrowRight className='pointer-events-none size-4' />
      </Handle>
    </div>
  )
}

function NoteOnBoard({ data: { item }, selected }: NodeProps<NoteNode>) {
  const { onChange } = useBoard()
  return (
    <div
      style={{ width: NOTE_WIDTH }}
      className={cn(
        'rounded-lg bg-amber-100 text-stone-900 shadow-md',
        selected && 'outline-2 outline-offset-2 outline-primary'
      )}
    >
      <div className='flex h-7 items-center justify-between ps-2'>
        <GripHorizontal className='size-4 opacity-50' />
        <button
          type='button'
          aria-label='ลบโน้ต'
          className='nodrag nopan grid size-7 place-items-center rounded-lg outline-none hover:bg-black/10 focus-visible:ring-2 focus-visible:ring-ring'
          onClick={() => onChange((combo) => removeItems(combo, [item.id]))}
        >
          <X className='size-3.5' />
        </button>
      </div>
      {/* The hidden copy of the text makes the box as high as it needs. */}
      <div className='grid px-3 pb-3 text-sm leading-5 wrap-anywhere whitespace-pre-wrap *:col-start-1 *:row-start-1'>
        <span aria-hidden className='invisible min-h-10'>
          {item.text}{' '}
        </span>
        <textarea
          aria-label='โน้ตบนบอร์ด'
          placeholder='พิมพ์โน้ต…'
          rows={1}
          className='nodrag nopan nowheel size-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-stone-500'
          value={item.text}
          onChange={(event) =>
            onChange((combo) =>
              updateItem(combo, item.id, { text: event.target.value })
            )
          }
        />
      </div>
    </div>
  )
}

function LinkOnBoard({
  id,
  source,
  target,
  data,
  selected,
  markerEnd,
}: EdgeProps<LinkEdge>) {
  const { onChange, select } = useBoard()
  const from = useInternalNode(source)
  const to = useInternalNode(target)
  if (!from?.measured.width || !to?.measured.width) return null
  const box = ({ internals, measured }: typeof from) => ({
    ...internals.positionAbsolute,
    width: measured.width ?? 0,
    height: measured.height ?? 0,
  })
  const [start, end] = linkEnds(box(from), box(to))
  const path = `M${start.x},${start.y}L${end.x},${end.y}`
  const text = data?.item.text ?? ''
  return (
    <>
      <path
        d={path}
        markerEnd={markerEnd}
        className={cn(
          'react-flow__edge-path',
          selected ? 'stroke-3' : 'stroke-2'
        )}
      />
      {/* A wide invisible line that is easy to click. */}
      <path d={path} fill='none' stroke='transparent' strokeWidth={24} />
      <EdgeLabelRenderer>
        <div
          // Above the arrows, which rise when one of their cards is selected.
          className='nodrag nopan pointer-events-auto absolute z-1001'
          style={{
            transform: `translate(-50%, -50%) translate(${(start.x + end.x) / 2}px, ${(start.y + end.y) / 2}px)`,
          }}
        >
          {selected ? (
            <div className='flex items-center rounded-lg border bg-card shadow-md'>
              <input
                autoFocus
                aria-label='ข้อความบนเส้น'
                placeholder='เช่น เรียกลงสนาม'
                className='w-40 bg-transparent px-2 py-1 text-sm outline-none'
                value={text}
                onChange={(event) =>
                  onChange((combo) =>
                    updateItem(combo, id, { text: event.target.value })
                  )
                }
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.nativeEvent.isComposing)
                    select('')
                }}
              />
              <button
                type='button'
                aria-label='ลบเส้น'
                className='grid size-8 place-items-center text-destructive outline-none focus-visible:ring-2 focus-visible:ring-ring'
                onClick={() => onChange((combo) => removeItems(combo, [id]))}
              >
                <Trash2 className='size-4' />
              </button>
            </div>
          ) : (
            text && (
              <button
                type='button'
                className='max-w-48 rounded-md bg-primary px-2 py-0.5 text-[13px] font-semibold wrap-anywhere text-primary-foreground shadow'
                onClick={() => select(id)}
              >
                {text}
              </button>
            )
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  )
}

const nodeTypes = { card: CardOnBoard, note: NoteOnBoard }
const edgeTypes = { link: LinkOnBoard }

/** A free canvas for one combo. Needs a ReactFlowProvider around it. */
export function ComboBoard({
  combo,
  children,
  ...actions
}: {
  combo: Combo
  /** Shown over the board. */
  children?: ReactNode
} & Omit<BoardActions, 'select'>) {
  const { byId, inDeck, onChange, onOpen } = actions
  const { screenToFlowPosition } = useReactFlow()
  // An empty board would wait for its first card and then move it away from
  // where it was dropped.
  const [fitAtStart] = useState(combo.cards.length + combo.notes.length > 0)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [sizes, setSizes] = useState<
    Record<string, { width: number; height: number }>
  >({})

  const nodes = useMemo(() => {
    const common = ({ id, x, y }: ComboCard | ComboNote) => ({
      id,
      position: { x, y },
      measured: sizes[id],
      selected: selected.has(id),
    })
    return [
      ...combo.cards.map(
        (item): BoardNode => ({ ...common(item), type: 'card', data: { item } })
      ),
      ...combo.notes.map(
        (item): BoardNode => ({ ...common(item), type: 'note', data: { item } })
      ),
    ]
  }, [combo.cards, combo.notes, sizes, selected])
  const edges = useMemo(
    () =>
      combo.links.map(
        (item): LinkEdge => ({
          id: item.id,
          type: 'link',
          source: item.from,
          target: item.to,
          selected: selected.has(item.id),
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: 'var(--foreground)',
            width: 16,
            height: 16,
          },
          data: { item },
        })
      ),
    [combo.links, selected]
  )

  const applySelection = (changes: { id: string; selected: boolean }[]) => {
    if (changes.length === 0) return
    setSelected((current) => {
      const next = new Set(current)
      for (const change of changes)
        if (change.selected) next.add(change.id)
        else next.delete(change.id)
      return next
    })
  }
  const remove = (changes: { id: string }[]) => {
    if (changes.length === 0) return
    const ids = changes.map(({ id }) => id)
    onChange((current) => removeItems(current, ids))
  }

  const connect = ({ source, target }: Connection) => {
    if (source === target) return
    const id = crypto.randomUUID()
    onChange((current) => addLink(current, { id, from: source, to: target }))
    // Opens the new arrow for typing.
    setSelected(new Set([id]))
  }

  const board = useMemo(
    () => ({
      byId,
      inDeck,
      onChange,
      onOpen,
      select: (id: string) => setSelected(new Set(id ? [id] : [])),
    }),
    [byId, inDeck, onChange, onOpen]
  )

  return (
    <BoardContext value={board}>
      <ReactFlow<BoardNode, LinkEdge>
        aria-label={`บอร์ด ${combo.name}`}
        className='[--xy-background-color:transparent] [--xy-edge-stroke-selected:var(--foreground)] [--xy-edge-stroke:var(--foreground)]'
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView={fitAtStart}
        fitViewOptions={{ maxZoom: 1, padding: '8%' }}
        minZoom={0.2}
        deleteKeyCode={['Backspace', 'Delete']}
        connectionRadius={10}
        zoomOnDoubleClick={false}
        onNodesChange={(changes) => {
          const moves = changes
            .getByType('position')
            .flatMap(({ id, position }) => (position ? [{ id, position }] : []))
          if (moves.length > 0)
            onChange((current) =>
              moves.reduce(
                (next, { id, position }) => updateItem(next, id, position),
                current
              )
            )
          const measured = changes
            .getByType('dimensions')
            .flatMap(({ id, dimensions }) =>
              dimensions ? [[id, dimensions] as const] : []
            )
          if (measured.length > 0)
            setSizes((current) => ({
              ...current,
              ...Object.fromEntries(measured),
            }))
          applySelection(changes.getByType('select'))
          remove(changes.getByType('remove'))
        }}
        onEdgesChange={(changes) => {
          applySelection(changes.getByType('select'))
          remove(changes.getByType('remove'))
        }}
        onConnect={connect}
        onDragOver={(event) => {
          const { types } = event.dataTransfer
          if (!types.includes(CARD_DRAG) && !types.includes(FOE_DRAG)) return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'copy'
        }}
        onDrop={(event) => {
          const foeId = event.dataTransfer.getData(FOE_DRAG)
          const cardId = foeId || event.dataTransfer.getData(CARD_DRAG)
          if (!cardId) return
          event.preventDefault()
          const { x, y } = screenToFlowPosition({
            x: event.clientX,
            y: event.clientY,
          })
          const { width, height } = cardSize(false)
          onChange((current) =>
            addCard(
              current,
              cardId,
              {
                x: Math.round(x - width / 2),
                y: Math.round(y - height / 2),
              },
              foeId !== ''
            )
          )
        }}
      >
        <Background gap={24} />
        <Controls
          showInteractive={false}
          className='overflow-hidden rounded-lg border bg-card shadow'
        />
        {children}
      </ReactFlow>
    </BoardContext>
  )
}
