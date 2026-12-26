import { useReactFlow, useReactFlowStoreApi } from '@xyflow/react'
import {
  addCard,
  addDon,
  addNote,
  type Combo,
  freeSpot,
  newCombo,
} from '../data/combos'

export type ChangeCombos = (change: (combos: Combo[]) => Combo[]) => void

/** Changes to the open combo, for the panel and the tray beside it. */
export function useComboEditor(
  combos: Combo[],
  openId: string | null,
  onOpenId: (id: string) => void,
  onChange: ChangeCombos
) {
  const { fitView } = useReactFlow()
  const { viewportStore } = useReactFlowStoreApi()
  const combo = combos.find(({ id }) => id === openId) ?? combos[0]

  const update = (change: (combo: Combo) => Combo) => {
    if (!combo) return
    onChange((all) =>
      all.map((item) => (item.id === combo.id ? change(item) : item))
    )
  }
  const add = () => {
    const names = new Set(combos.map(({ name }) => name))
    let number = combos.length + 1
    while (names.has(`คอมโบ ${number}`)) number++
    const added = newCombo(`คอมโบ ${number}`)
    onChange((all) => [...all, added])
    onOpenId(added.id)
  }
  /** Finds room for something new, and shows it if it is out of sight. */
  const place = (
    put: (combo: Combo, at: { x: number; y: number }) => Combo
  ) => {
    if (!combo) return
    const {
      transform: [left, top, zoom],
      width,
      height,
    } = viewportStore.getState()
    const view = {
      x: -left / zoom,
      y: -top / zoom,
      width: width / zoom,
      height: height / zoom,
    }
    const at = freeSpot(combo, view)
    update((current) => put(current, at))
    if (at.y + 180 > view.y + view.height || at.x + 130 > view.x + view.width)
      setTimeout(() => void fitView({ maxZoom: 1, duration: 200 }), 100)
  }
  return {
    combo,
    update,
    add,
    placeCard: (cardId: string, foe: boolean) =>
      place((current, at) => addCard(current, cardId, at, foe)),
    placeNote: () => place(addNote),
    placeDon: () => place((current, at) => addDon(current, at)),
  }
}
