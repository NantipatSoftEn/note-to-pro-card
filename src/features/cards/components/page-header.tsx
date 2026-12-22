import { type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Header } from '@/components/layout/header'
import { ThemeSwitch } from '@/components/theme-switch'
import { type useCards } from '../data/use-cards'

export function PageHeader({ children }: { children?: ReactNode }) {
  return (
    <Header fixed>
      <div className='min-w-0 flex-1'>{children}</div>
      <ThemeSwitch />
    </Header>
  )
}

/** Tells the user when card data is still loading or did not load. */
export function CardDataStatus({
  isLoading,
  isError,
  effectsLoading,
  effectsFailed,
  retry,
}: Omit<ReturnType<typeof useCards>, 'cards' | 'byId'>) {
  if (isLoading)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        กำลังโหลดข้อมูลการ์ด
      </p>
    )
  if (isError || effectsFailed)
    return (
      <div
        role='alert'
        className='flex flex-wrap items-center gap-3 rounded-md border p-3 text-sm'
      >
        <span>
          {isError
            ? 'โหลดข้อมูลการ์ดไม่สำเร็จ โน้ตและเด็คของคุณยังอยู่ครบ'
            : 'โหลดเอฟเฟกต์ของการ์ดบางส่วนไม่สำเร็จ'}
        </span>
        <Button size='sm' variant='outline' onClick={retry}>
          ลองใหม่
        </Button>
      </div>
    )
  if (effectsLoading)
    return (
      <p role='status' className='text-sm text-muted-foreground'>
        กำลังโหลดเอฟเฟกต์ของการ์ด
      </p>
    )
  return null
}
