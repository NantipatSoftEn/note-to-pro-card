import { useState } from 'react'
import { Cloud, CloudOff, KeyRound, LogOut, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { ChangePasswordDialog } from '@/features/account/change-password-dialog'
import { useSession } from '@/features/account/session'
import { signOut, syncNow, useSync } from './sync'

const STATUS_TEXT = {
  idle: 'รอซิงก์',
  syncing: 'กำลังซิงก์',
  synced: 'ซิงก์แล้ว',
  error: 'ซิงก์ไม่สำเร็จ',
}

/** The account and sync status at the bottom of the sidebar. */
export function SyncMenu() {
  const email = useSession((state) => state.email)
  const status = useSync((state) => state.status)

  const [changing, setChanging] = useState(false)

  const leave = async () => {
    if (!(await signOut()))
      toast.error('ยังออกจากระบบไม่ได้ เพราะซิงก์ข้อมูลล่าสุดไม่สำเร็จ')
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton size='lg'>
              {status === 'error' ? <CloudOff /> : <Cloud />}
              <span className='grid min-w-0'>
                <span className='truncate'>{email}</span>
                <span
                  role='status'
                  className='truncate text-xs text-muted-foreground'
                >
                  {STATUS_TEXT[status]}
                </span>
              </span>
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent side='top' align='start'>
            <DropdownMenuItem onSelect={() => void syncNow()}>
              <RefreshCw /> ซิงก์ตอนนี้
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setChanging(true)}>
              <KeyRound /> เปลี่ยนรหัสผ่าน
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void leave()}>
              <LogOut /> ออกจากระบบ
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <ChangePasswordDialog open={changing} onOpenChange={setChanging} />
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
