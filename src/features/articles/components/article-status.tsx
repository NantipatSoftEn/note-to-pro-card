import { Button } from '@/components/ui/button'

/** Tells the user when something of an article is loading or did not load. */
export function ArticleStatus({
  query,
}: {
  query: { isLoading: boolean; isError: boolean; refetch: () => unknown }
}) {
  if (query.isLoading)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        กำลังโหลดบทความ
      </p>
    )
  if (query.isError)
    return (
      <div role='alert' className='flex items-center gap-3 text-sm'>
        โหลดบทความไม่สำเร็จ
        <Button
          size='sm'
          variant='outline'
          onClick={() => void query.refetch()}
        >
          ลองใหม่
        </Button>
      </div>
    )
  return null
}
