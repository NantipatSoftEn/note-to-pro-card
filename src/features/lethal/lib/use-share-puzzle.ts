import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { type Puzzle, toShareCode } from '../data/puzzle'

/** Copies a link that holds the whole puzzle, but not its answer. */
export function useSharePuzzle() {
  const router = useRouter()
  return async (puzzle: Puzzle) => {
    const { href } = router.buildLocation({
      to: '/lethal/shared',
      search: { puzzle: toShareCode(puzzle) },
    })
    try {
      await navigator.clipboard.writeText(window.location.origin + href)
      toast.success('คัดลอกลิงก์โจทย์แล้ว เฉลยไม่ได้อยู่ในลิงก์')
    } catch {
      toast.error('คัดลอกลิงก์ไม่สำเร็จ')
    }
  }
}
