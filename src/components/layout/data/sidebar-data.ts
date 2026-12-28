import {
  BookOpenText,
  History,
  Layers,
  NotebookPen,
  Palette,
  SquareLibrary,
  SquarePlay,
  Swords,
  Users,
  Workflow,
} from 'lucide-react'
import { useSession } from '@/features/account/session'
import { type SidebarData } from '../types'

const sidebarData: SidebarData = {
  navGroups: [
    {
      title: 'สมุดการ์ด',
      items: [
        { title: 'คลังการ์ด', url: '/cards', icon: SquareLibrary },
        { title: 'โน้ตของฉัน', url: '/notes', icon: NotebookPen },
        { title: 'เด็ค', url: '/decks', icon: Layers },
        { title: 'รายการคอมโบ', url: '/combos', icon: Workflow },
        { title: 'ฝึกปิดเกม', url: '/lethal', icon: Swords },
        { title: 'รีเพลย์', url: '/replays', icon: History },
        { title: 'บทความ', url: '/articles', icon: BookOpenText },
        { title: 'วิดีโอ', url: '/videos', icon: SquarePlay },
      ],
    },
    {
      title: 'ตั้งค่า',
      items: [
        { title: 'หน้าตาเว็บ', url: '/settings/appearance', icon: Palette },
      ],
    },
  ],
}

const ownerSidebarData: SidebarData = {
  navGroups: sidebarData.navGroups.map((group, i, groups) =>
    i === groups.length - 1
      ? {
          ...group,
          items: [
            { title: 'สมาชิก', url: '/members', icon: Users },
            ...group.items,
          ],
        }
      : group
  ),
}

/** The menu, with the pages that only the owner can use when they are one. */
export const useSidebarData = (): SidebarData =>
  useSession((state) => state.isOwner) ? ownerSidebarData : sidebarData
