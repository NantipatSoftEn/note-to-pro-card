import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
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
  useReactFlowStoreApi,
  useConnectionStore,
} from '@xyflow/react'
import '@xyflow/react/base.css'
import { ArrowRight, GripHorizontal, Info, Star, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { CardFace } from '@/features/cards/components/card-face'
import {
  addCard,
  addDon,
  addFrame,
  addLink,
  boardColor,
  type Box,
  cardSize,
  carriedBy,
  clipSize,
  copyItems,
  type Combo,
  type ComboCard,
  type ComboDon,
  type ComboFrame,
  type ComboLink,
  type ComboNote,
  donBox,
  linkEnds,
  lockedIds,
  moveItems,
  NOTE_WIDTH,
  pasteItems,
  removeItems,
  settleDons,
  updateItem,
} from '../data/combos'
import { useBoardClip } from './board-clip'
import {
  type BoardActions,
  BoardContext,
  onHover,
  paperButton,
  round,
  useBoard,
} from './board-context'
import { ColorPicker } from './color-picker'
import { CARD_DRAG, DON_DRAG, FOE_DRAG } from './combo-tray'
import { CopyBar } from './copy-bar'
import { type DonNode, DonOnBoard } from './don-on-board'
import { DrawFrame } from './draw-frame'
import { type FrameNode, FrameOnBoard } from './frame-on-board'

type CardNode = Node<{ item: ComboCard }, 'card'>
type NoteNode = Node<{ item: ComboNote }, 'note'>
type BoardNode = CardNode | NoteNode | FrameNode | DonNode
type LinkEdge = Edge<{ item: ComboLink }, 'link'>

function CardOnBoard({ data: { item }, selected }: NodeProps<CardNode>) {
  const { byId, inDeck, onChange, onOpen, readOnly, locked } = useBoard()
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
      {!item.foe && !readOnly && (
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
      {!readOnly && !locked.has(item.id) && (
        <button
          type='button'
          aria-label={`เอา ${name} ออกจากบอร์ด`}
          className={cn(round, '-end-2 -top-2', onHover(selected))}
          onClick={() => onChange((combo) => removeItems(combo, [item.id]))}
        >
          <X />
        </button>
      )}
      {card && (
        <button
          type='button'
          aria-label={`ดูรายละเอียด ${name}`}
          className={cn(
            round,
            'start-1 bottom-4',
            // There is nothing to select on a board that is only shown.
            !readOnly && onHover(selected)
          )}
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
        className={cn(
          'z-30 grid size-8 place-items-center rounded-full border-2 border-background bg-primary text-primary-foreground shadow [&.clickconnecting]:ring-4 [&.clickconnecting]:ring-ring',
          // Hidden, not left out, because arrows need it.
          readOnly && 'invisible'
        )}
      >
        <ArrowRight className='pointer-events-none size-4' />
      </Handle>
    </div>
  )
}

function NoteOnBoard({ data: { item }, selected }: NodeProps<NoteNode>) {
  const { onChange, readOnly, locked } = useBoard()
  return (
    <div
      style={{
        width: NOTE_WIDTH,
        backgroundColor: boardColor(item.color).paper,
      }}
      className={cn(
        'rounded-lg text-stone-900 shadow-md',
        selected && 'outline-2 outline-offset-2 outline-primary'
      )}
    >
      {readOnly ? (
        <div className='h-3' />
      ) : (
        <div className='flex h-7 items-center ps-2'>
          <GripHorizontal className='me-auto size-4 opacity-50' />
          <ColorPicker
            label='เปลี่ยนสีโน้ต'
            value={item.color ?? 'yellow'}
            onChange={(color) =>
              onChange((combo) => updateItem(combo, item.id, { color }))
            }
          />
          {!locked.has(item.id) && (
            <button
              type='button'
              aria-label='ลบโน้ต'
              className={paperButton}
              onClick={() => onChange((combo) => removeItems(combo, [item.id]))}
            >
              <X />
            </button>
          )}
        </div>
      )}
      {/* The hidden copy of the text makes the box as high as it needs. */}
      <div className='grid px-3 pb-3 text-sm leading-5 wrap-anywhere whitespace-pre-wrap *:col-start-1 *:row-start-1'>
        <span aria-hidden className='invisible min-h-10'>
          {item.text}{' '}
        </span>
        <textarea
          aria-label='โน้ตบนบอร์ด'
          placeholder={readOnly ? '' : 'พิมพ์โน้ต…'}
          readOnly={readOnly}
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

const nodeTypes = {
  card: CardOnBoard,
  note: NoteOnBoard,
  frame: FrameOnBoard,
  don: DonOnBoard,
}
const edgeTypes = { link: LinkOnBoard }

/** React Flow raises a selected node by this much. */
const SELECTED_RISE = 1000

/** A free canvas for one combo. Needs a ReactFlowProvider around it. */
export function ComboBoard({
  combo,
  drawing = false,
  onDrawn,
  children,
  ...actions
}: {
  combo: Combo
  /** Whether the next drag draws a group box. */
  drawing?: boolean
  onDrawn?: () => void
  /** Shown over the board. */
  children?: ReactNode
} & Omit<BoardActions, 'select' | 'locked'>) {
  const { byId, inDeck, onChange, onOpen, readOnly } = actions
  const { screenToFlowPosition, fitView, getViewport } = useReactFlow()
  const { optionsStore, viewportStore } = useReactFlowStoreApi()
  // An empty board would wait for its first card and then move it away from
  // where it was dropped.
  const [fitAtStart] = useState(
    combo.cards.length +
      combo.notes.length +
      (combo.frames?.length ?? 0) +
      (combo.dons?.length ?? 0) >
      0
  )
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [sizes, setSizes] = useState<
    Record<string, { width: number; height: number }>
  >({})

  const wrapper = useRef<HTMLDivElement>(null)
  /** Whether an arrow is being drawn, by a drag or with two taps. */
  const connecting = useConnectionStore(
    (state) =>
      state.connection.inProgress || state.connectionClickStartHandle !== null
  )
  /** Whether a drag marks an area, and taps add to what is selected. */
  const [picking, setPicking] = useState(false)
  const locked = useMemo(() => lockedIds(combo), [combo])
  /** What the boxes that are being dragged take along, set as a drag starts. */
  const carried = useRef<string[] | undefined>(undefined)

  const nodes = useMemo(() => {
    const frames = [...(combo.frames ?? [])].sort(
      (a, b) => b.width * b.height - a.width * a.height
    )
    /** Behind the cards, the small ones in front, also when selected. */
    const depth = new Map(
      frames.map(({ id }, i) => [
        id,
        i - frames.length - (selected.has(id) ? SELECTED_RISE : 0),
      ])
    )
    const common = ({
      id,
      x,
      y,
    }: ComboCard | ComboNote | ComboFrame | ComboDon) => ({
      id,
      position: { x, y },
      measured: sizes[id],
      selected: selected.has(id),
      draggable: !readOnly && !locked.has(id),
      deletable: !locked.has(id),
    })
    return [
      ...(combo.frames ?? []).map((item): BoardNode => {
        const size = { width: item.width, height: item.height }
        return {
          ...common(item),
          ...size,
          measured: size,
          zIndex: depth.get(item.id),
          type: 'frame',
          data: { item },
        }
      }),
      ...combo.cards.map(
        (item): BoardNode => ({ ...common(item), type: 'card', data: { item } })
      ),
      ...combo.notes.map(
        (item): BoardNode => ({ ...common(item), type: 'note', data: { item } })
      ),
      ...(combo.dons ?? []).map(
        (item): BoardNode => ({
          ...common(item),
          // Rises with its card, to stay on top of it.
          zIndex: item.on && selected.has(item.on) ? SELECTED_RISE : 0,
          type: 'don',
          data: { item },
        })
      ),
    ]
  }, [
    combo.cards,
    combo.notes,
    combo.frames,
    combo.dons,
    sizes,
    selected,
    locked,
    readOnly,
  ])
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
      readOnly,
      locked,
      select: (id: string) => setSelected(new Set(id ? [id] : [])),
    }),
    [byId, inDeck, onChange, onOpen, readOnly, locked]
  )

  const draw = (box: Box) => {
    const id = crypto.randomUUID()
    onChange((current) => addFrame(current, id, box))
    setSelected(new Set([id]))
    onDrawn?.()
  }
  const { clip, setClip } = useBoardClip()
  const picked = nodes.filter((node) => node.selected).map(({ id }) => id)
  const copy = () => {
    if (picked.length === 0) return
    const copied = copyItems(combo, picked)
    setClip(copied)
    toast.success(`คัดลอก ${clipSize(copied)} ชิ้นแล้ว`)
  }
  const paste = () => {
    if (!clip) return
    const { x, y, zoom } = getViewport()
    const { width, height } = viewportStore.getState()
    const view = {
      x: -x / zoom,
      y: -y / zoom,
      width: width / zoom,
      height: height / zoom,
    }
    const pasted = pasteItems(combo, clip, view)
    onChange(() => pasted.combo)
    setSelected(new Set(pasted.ids))
    const { box } = pasted
    if (
      box.x < view.x ||
      box.y < view.y ||
      box.x + box.width > view.x + view.width ||
      box.y + box.height > view.y + view.height
    )
      setTimeout(() => void fitView({ maxZoom: 1, duration: 200 }), 100)
  }

  // While several items are picked, a tap adds one instead of replacing them.
  useEffect(() => {
    optionsStore.setState({ multiSelectionActive: picking })
  }, [optionsStore, picking])

  const onKey = useRef<(event: KeyboardEvent) => void>(undefined)
  useEffect(() => {
    onKey.current = (event) => {
      const target = event.target as HTMLElement
      if (
        readOnly ||
        event.defaultPrevented ||
        !(event.ctrlKey || event.metaKey) ||
        event.shiftKey ||
        event.altKey ||
        target.closest('input, textarea, select, [contenteditable]') ||
        // Keys pressed in a dialog over the board are not for the board.
        !(target === document.body || wrapper.current?.contains(target))
      )
        return
      // By place on the keyboard, because a Thai layout has other letters.
      if (event.code === 'KeyC' && picked.length > 0) {
        // Leaves the copying of marked text to the browser.
        if (window.getSelection()?.toString()) return
        event.preventDefault()
        copy()
      } else if (event.code === 'KeyV' && clip) {
        event.preventDefault()
        paste()
      }
    }
  })
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onKey.current?.(event)
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [])

  const startDrag = (dragged: { id: string }[]) => {
    carried.current = carriedBy(
      combo,
      dragged.map(({ id }) => id)
    )
  }
  const stopDrag = (dragged: { id: string }[]) => {
    carried.current = undefined
    const ids = dragged.map(({ id }) => id)
    if (combo.dons?.some(({ id }) => ids.includes(id)))
      onChange((current) => settleDons(current, ids))
  }

  return (
    <BoardContext value={board}>
      <ReactFlow<BoardNode, LinkEdge>
        ref={wrapper}
        aria-label={`บอร์ด ${combo.name}`}
        // The area that was marked must not cover the cards in it.
        className={cn(
          String.raw`[--xy-background-color:transparent] [--xy-edge-stroke-selected:var(--foreground)] [--xy-edge-stroke:var(--foreground)] [&_.react-flow\_\_nodesselection-rect]:pointer-events-none!`,
          // An arrow must reach the card under a pile.
          connecting &&
            String.raw`[&_.react-flow\_\_node-don]:pointer-events-none!`
        )}
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView={fitAtStart}
        fitViewOptions={{ maxZoom: 1, padding: '8%' }}
        minZoom={0.2}
        nodesDraggable={!readOnly}
        selectionOnDrag={picking}
        // Without this, a finger moves the board instead of marking an area.
        panOnDrag={!picking}
        // Releasing the key would end the picking of several items.
        multiSelectionKeyCode={picking ? null : ['Meta', 'Control']}
        nodesConnectable={!readOnly}
        elementsSelectable={!readOnly}
        nodesFocusable={!readOnly}
        edgesFocusable={!readOnly}
        deleteKeyCode={readOnly ? null : ['Backspace', 'Delete']}
        connectionRadius={10}
        zoomOnDoubleClick={false}
        onNodeDragStart={(_, node, dragged) =>
          startDrag(dragged.length > 0 ? dragged : [node])
        }
        onSelectionDragStart={(_, dragged) => startDrag(dragged)}
        onNodeDragStop={(_, node, dragged) =>
          stopDrag(dragged.length > 0 ? dragged : [node])
        }
        onSelectionDragStop={(_, dragged) => stopDrag(dragged)}
        onNodesChange={(changes) => {
          // A box also moves when it is resized by its upper or left side, and
          // then it leaves what is inside in place.
          const resized = changes
            .getByType('dimensions')
            .flatMap(({ id, dimensions, resizing }) =>
              resizing && dimensions ? [{ id, ...dimensions }] : []
            )
          if (resized.length > 0) {
            const places = changes.getByType('position')
            onChange((current) =>
              resized.reduce((next, { id, width, height }) => {
                const position = places.find((move) => move.id === id)?.position
                return updateItem(next, id, { width, height, ...position })
              }, current)
            )
            return
          }
          const moves = changes
            .getByType('position')
            .flatMap(({ id, position }) => (position ? [{ id, position }] : []))
          const along = carried.current
          if (moves.length > 0)
            onChange((current) => moveItems(current, moves, along))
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
          if (readOnly) return
          const { types } = event.dataTransfer
          if (![CARD_DRAG, FOE_DRAG, DON_DRAG].some((t) => types.includes(t)))
            return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'copy'
        }}
        onDrop={(event) => {
          const foeId = event.dataTransfer.getData(FOE_DRAG)
          const cardId = foeId || event.dataTransfer.getData(CARD_DRAG)
          const isDon = event.dataTransfer.types.includes(DON_DRAG)
          if (!cardId && !isDon) return
          event.preventDefault()
          const { x, y } = screenToFlowPosition({
            x: event.clientX,
            y: event.clientY,
          })
          if (isDon) {
            const id = crypto.randomUUID()
            const { width, height } = donBox({
              x: 0,
              y: 0,
              count: 1,
              rested: false,
            })
            const at = {
              x: Math.round(x - width / 2),
              y: Math.round(y - height / 2),
            }
            onChange((current) => addDon(current, at, id))
            // Opens the buttons for the number.
            setSelected(new Set([id]))
            return
          }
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
        {!readOnly && !drawing && (
          <CopyBar
            picking={picking}
            picked={picked.length}
            copied={clip ? clipSize(clip) : 0}
            onPicking={() => {
              setPicking(!picking)
              if (picking) setSelected(new Set())
            }}
            onCopy={copy}
            onPaste={paste}
          />
        )}
        {drawing && <DrawFrame onDraw={draw} onCancel={() => onDrawn?.()} />}
      </ReactFlow>
    </BoardContext>
  )
}
