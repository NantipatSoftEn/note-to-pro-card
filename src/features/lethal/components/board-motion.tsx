import { Component, createRef, type RefObject } from 'react'
import { type Game } from '../data/game'
import { cardMoves, donMoves, type Spot } from '../data/moves'
import { type Owner } from '../data/puzzle'
import { ARROW_FLIGHT, FlyingArrow, type Point } from './attack-arrow'

/** Shows how the board got from one moment to the next. */
export type Motion = {
  /** The moment's number. Only a step to the next one is animated. */
  at: number
  /** 2 is twice as fast. */
  speed?: number
}

/** What was let go after a drag, and where. */
export type Dropped = { source: string; at: Point }

type Props = Motion & {
  sides: Pick<Game, Owner>
  fighting?: string[]
  dropped: RefObject<Dropped | null>
}
/** How a card lies: its middle in the layer, its own width, and its turn. */
type Pose = Point & { width: number; angle: number }
type Start = { pose: Pose; look: Element }
type Before = {
  cards: { id: string; to: Spot; start?: Start; from?: Pose }[]
  dons: Record<Owner, Pose[]>
  donDecks: Record<Owner, Pose | undefined>
  pieces: Map<string, Pose>
  /** Middles of the cards beside the others of their mat or hand. */
  places: Map<string, Point>
  tops: Record<Owner, Start | undefined>
}
type State = { arrow: { key: number; from: Point; at: Point } | null }

const FLIGHT = 400
const SLIDE = 250
/** Between two cards that leave together, and between the first and last. */
const GAP = 100
const LONGEST_WAIT = 600
const EASE = 'cubic-bezier(0.3, 0, 0.2, 1)'
const OWNERS: Owner[] = ['me', 'foe']

const wantsStill = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A layer over the board that moves copies of the cards.
 *
 * It is a class because only `getSnapshotBeforeUpdate` can measure the cards
 * right before they leave their old places.
 */
export class BoardMotion extends Component<Props, State> {
  state: State = { arrow: null }
  layer = createRef<HTMLDivElement>()
  running = new Set<Animation>()
  /** The copies that are on their way, by the card's id. */
  copies = new Map<string, { copy: Element; stop: () => void }>()
  seen = new Map<string, Spot>()
  arrows = 0

  componentWillUnmount() {
    this.stopAll()
  }

  getSnapshotBeforeUpdate(old: Props): Before | null {
    const { at, sides } = this.props
    if (at !== old.at + 1 || wantsStill()) return null
    const board = this.board()
    if (!board) return null
    const before: Before = {
      cards: cardMoves(old.sides, sides, this.seen).map(({ id, from, to }) => {
        const start = this.startOf(id)
        return { id, to, start, from: start?.pose ?? this.poseOfSpot(from) }
      }),
      dons: { me: [], foe: [] },
      donDecks: { me: undefined, foe: undefined },
      pieces: new Map(),
      places: this.places(),
      tops: { me: undefined, foe: undefined },
    }
    for (const element of board.querySelectorAll('[data-piece]')) {
      const { piece } = (element as HTMLElement).dataset
      const pose = this.pose(element.firstElementChild)
      if (piece && pose) before.pieces.set(piece, pose)
    }
    for (const owner of OWNERS) {
      before.dons[owner] = this.donCards(owner).flatMap(
        (card) => this.pose(card) ?? []
      )
      before.donDecks[owner] = this.pose(this.donDeck(owner))
      const top = old.sides[owner].trash.at(-1)
      before.tops[owner] = top && this.startOf(top.id)
    }
    return before
  }

  componentDidUpdate(old: Props, _: State, before: Before | null) {
    const { at, sides, fighting, dropped } = this.props
    const drop = dropped.current
    dropped.current = null
    if (at === old.at) return
    if (!before) {
      this.stopAll()
      this.seen.clear()
      if (this.state.arrow) this.setState({ arrow: null })
      return
    }
    this.slide(before.places)

    const flights: ((delay: number) => void)[] = []
    for (const { id, to, start, from } of before.cards) {
      const target = this.visual(id)
      const end = this.pose(target) ?? this.poseOfSpot(to)
      // A drawn card stays face down until it lies in its place.
      const look =
        start?.look ?? this.find(`[data-spot="${to.owner}-deck"] svg`)
      const begin =
        drop?.source === id
          ? { ...this.inLayer(drop.at), width: 80, angle: 4 }
          : from
      if (!begin || !end || !look) continue
      const top = to.zone === 'trash' && target && before.tops[to.owner]
      flights.push((delay) => {
        // The card that was on top stays there until this one lands.
        if (top) this.fly(top.look, top.pose, top.pose, delay)
        this.fly(look, begin, end, delay, { id, target: target?.parentElement })
      })
    }
    for (const owner of OWNERS) {
      const side = sides[owner]
      const was = old.sides[owner]
      const { given, returned, drawn } = donMoves(was, side)
      const cards = this.donCards(owner)
      const deck = this.donDeck(owner)
      const deckPose = this.pose(deck)
      const byHand = drop?.source === `don-${owner}`
      given.forEach((id, i) => {
        // The one that was dragged is already there.
        if (byHand) return
        const begin =
          before.dons[owner][was.don - 1 - i] ?? before.dons[owner][0]
        const end = this.pose(this.visual(id))
        if (deck && begin && end)
          flights.push((delay) =>
            this.fly(deck, begin, { ...end, width: begin.width }, delay)
          )
      })
      const arriving = returned.length + Math.max(drawn, 0)
      const last = side.don > was.don ? side.don : cards.length
      const places = cards.slice(Math.max(last - arriving, 0), last)
      const starts = [
        ...returned.map((id) => before.pieces.get(id)),
        ...Array.from(
          { length: Math.max(drawn, 0) },
          () => before.donDecks[owner]
        ),
      ]
      starts.forEach((begin, i) => {
        const target = places[i]
        const end = this.pose(target)
        if (deck && begin && end)
          flights.push((delay) =>
            this.fly(deck, { ...begin, width: end.width }, end, delay, {
              target,
            })
          )
      })
      for (let i = drawn; i < 0; i++) {
        const begin = before.dons[owner].at(i)
        if (deck && begin && deckPose)
          flights.push((delay) => this.fly(deck, begin, deckPose, delay))
      }
    }
    const gap = Math.min(GAP, LONGEST_WAIT / Math.max(flights.length - 1, 1))
    flights.forEach((start, i) => start(i * gap))

    if (fighting?.length === 2 && fighting.join() !== old.fighting?.join())
      this.attack(fighting[0], fighting[1])
  }

  board = () => this.layer.current?.parentElement ?? null
  find = (selector: string) => this.board()?.querySelector(selector) ?? null
  /** The picture of a card, without its numbers. */
  visual = (id: string) =>
    this.find(`[data-piece="${CSS.escape(id)}"]`)?.firstElementChild ?? null
  donCards = (owner: Owner) =>
    [...(this.find(`[data-spot="${owner}-cost"]`)?.children ?? [])].flatMap(
      (place) => place.firstElementChild ?? []
    )
  donDeck = (owner: Owner) =>
    this.find(`[data-spot="${owner}-don-deck"]`)?.firstElementChild ?? null

  inLayer({ x, y }: Point): Point {
    const origin = this.layer.current!.getBoundingClientRect()
    return { x: x - origin.left, y: y - origin.top }
  }

  middle(element: Element): Point {
    const rect = element.getBoundingClientRect()
    return this.inLayer({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    })
  }

  pose(element: Element | null | undefined): Pose | undefined {
    if (!element) return undefined
    const { width, scale, rotate } = getComputedStyle(element)
    return {
      ...this.middle(element),
      width: parseFloat(width) * (parseFloat(scale) || 1),
      angle: parseFloat(rotate) || 0,
    }
  }

  /** A place whose card is not drawn, such as one inside a pile. */
  poseOfSpot({ owner, zone }: Spot): Pose | undefined {
    const deck = this.pose(this.find(`[data-spot="${owner}-deck"]`))
    if (zone === 'deck' || !deck) return deck
    const place = this.find(`[data-drop="${owner}-${zone}"]`)
    if (!place) return undefined
    const card = zone === 'trash' && place.querySelector('[data-piece] > span')
    return (card && this.pose(card)) || { ...deck, ...this.middle(place) }
  }

  /** Where a card is now, on its way or in its place, and how it looks. */
  startOf(id: string): Start | undefined {
    const visual = this.visual(id)
    const pose = this.pose(visual)
    if (!visual || !pose) return undefined
    const flying = this.copies.get(id)
    return {
      pose: flying ? { ...pose, ...this.middle(flying.copy) } : pose,
      look: visual.cloneNode(true) as Element,
    }
  }

  places(): Map<string, Point> {
    const places = new Map<string, Point>()
    for (const element of this.board()?.querySelectorAll('[data-piece]') ??
      []) {
      const { piece } = (element as HTMLElement).dataset
      const area = element.closest('section')
      if (!piece || !area) continue
      const rect = element.getBoundingClientRect()
      const origin = area.getBoundingClientRect()
      places.set(piece, {
        x: rect.left - origin.left,
        y: rect.top - origin.top,
      })
    }
    return places
  }

  play(
    element: Element,
    frames: Keyframe[],
    duration: number,
    options: KeyframeAnimationOptions = {}
  ) {
    const speed = this.props.speed ?? 1
    const animation = element.animate(frames, {
      ...options,
      duration: duration / speed,
      delay: Number(options.delay ?? 0) / speed,
    })
    this.running.add(animation)
    animation.onfinish = () => this.running.delete(animation)
    return animation
  }

  /** Sends a copy across the board while the card itself waits unseen. */
  fly(
    look: Element,
    from: Pose,
    to: Pose,
    delay: number,
    { id, target }: { id?: string; target?: Element | null } = {}
  ) {
    const layer = this.layer.current
    if (!layer) return
    if (id) this.copies.get(id)?.stop()
    const copy = look.cloneNode(true) as HTMLElement | SVGElement
    for (const picture of copy.querySelectorAll('img'))
      picture.loading = 'eager'
    Object.assign(copy.style, {
      position: 'absolute',
      top: '0',
      left: '0',
      width: `${to.width}px`,
      height: 'auto',
      translate: 'none',
      rotate: 'none',
      scale: 'none',
      transition: 'none',
    })
    layer.append(copy)
    const at = ({ x, y, width, angle }: Pose) => ({
      transform: `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${angle}deg) scale(${width / to.width})`,
    })
    const flight = this.play(copy, [at(from), at(to)], FLIGHT, {
      delay,
      easing: EASE,
      fill: 'both',
    })
    const hiding =
      target &&
      this.play(target, [{ opacity: 0 }, { opacity: 0 }], delay + FLIGHT)
    const stop = () => {
      flight.cancel()
      hiding?.cancel()
      this.running.delete(flight)
      if (hiding) this.running.delete(hiding)
      copy.remove()
      if (id && this.copies.get(id)?.copy === copy) this.copies.delete(id)
    }
    if (id) this.copies.set(id, { copy, stop })
    flight.onfinish = stop
  }

  /** Cards that stay in a row make room or close up. */
  slide(before: Map<string, Point>) {
    for (const [id, now] of this.places()) {
      const old = before.get(id)
      const element = this.visual(id)?.parentElement
      if (!old || !element) continue
      const x = old.x - now.x
      const y = old.y - now.y
      if (Math.hypot(x, y) < 1) continue
      this.play(
        element,
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
        SLIDE,
        { easing: EASE }
      )
    }
  }

  attack(attacker: string, target: string) {
    const from = this.visual(attacker)
    const at = this.visual(target)
    if (!from || !at) return
    this.arrows++
    this.setState({
      arrow: { key: this.arrows, from: this.middle(from), at: this.middle(at) },
    })
    this.play(
      at.parentElement!,
      [0, -6, 6, -4, 4, 0].map((x) => ({ transform: `translateX(${x}px)` })),
      300,
      { delay: ARROW_FLIGHT }
    )
  }

  stopAll() {
    for (const animation of this.running) animation.cancel()
    this.running.clear()
    this.copies.clear()
    // The arrow is drawn by React. The rest are the copies.
    for (const copy of this.layer.current?.querySelectorAll(
      ':scope > :not([data-testid])'
    ) ?? [])
      copy.remove()
  }

  render() {
    const { arrow } = this.state
    return (
      <div
        ref={this.layer}
        aria-hidden
        data-testid='board-motion'
        className='pointer-events-none absolute inset-0 z-20'
      >
        {arrow && (
          <FlyingArrow
            {...arrow}
            key={arrow.key}
            speed={this.props.speed ?? 1}
            onEnd={() => this.setState({ arrow: null })}
          />
        )}
      </div>
    )
  }
}
