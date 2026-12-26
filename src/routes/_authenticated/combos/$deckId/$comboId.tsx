import { createFileRoute } from '@tanstack/react-router'
import { ComboView } from '@/features/combos/combo-view'

export const Route = createFileRoute('/_authenticated/combos/$deckId/$comboId')(
  {
    component: ComboView,
  }
)
