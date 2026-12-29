import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Shows or hides what we could not see during the game. */
export function HiddenButton({
  shows,
  onChange,
}: {
  shows: boolean
  onChange: (shows: boolean) => void
}) {
  return (
    <Button
      size='sm'
      variant='outline'
      aria-pressed={!shows}
      onClick={() => onChange(!shows)}
    >
      {shows ? <EyeOff /> : <Eye />}
      {shows ? 'ปิดมือคู่แข่งและไลฟ์' : 'เปิดมือคู่แข่งและไลฟ์'}
    </Button>
  )
}
