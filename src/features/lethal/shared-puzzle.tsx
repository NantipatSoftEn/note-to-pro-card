import { useMemo } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import { fromShareCode } from './data/puzzle'
import { PuzzlePage } from './play-puzzle'

const route = getRouteApi('/_authenticated/lethal/shared')

/** A puzzle opened from a share link. It is saved only when the user asks. */
export function SharedPuzzle() {
  const { puzzle: code = '' } = route.useSearch()
  const puzzle = useMemo(() => fromShareCode(code), [code])
  const savePuzzle = useCollection((state) => state.savePuzzle)
  const navigate = useNavigate()
  return (
    <PuzzlePage
      puzzle={puzzle}
      actions={
        puzzle && (
          <Button
            variant='outline'
            onClick={() => {
              savePuzzle(puzzle)
              toast.success('เก็บเป็นโจทย์ของคุณแล้ว')
              void navigate({ to: '/lethal' })
            }}
          >
            เก็บเป็นโจทย์ของฉัน
          </Button>
        )
      }
    />
  )
}
