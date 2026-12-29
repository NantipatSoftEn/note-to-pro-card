import { toast } from 'sonner'

/** The start of the game's number on oplaytcg.com. A press copies all of it. */
export function MatchId({ id }: { id: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(id)
      toast.success('คัดลอกเลขแมตช์แล้ว')
    } catch {
      toast.error('คัดลอกเลขแมตช์ไม่สำเร็จ')
    }
  }
  return (
    <button
      type='button'
      title={`คัดลอกเลขแมตช์ ${id}`}
      className='relative rounded font-mono underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring'
      onClick={() => void copy()}
    >
      #{id.slice(0, 8)}
    </button>
  )
}
