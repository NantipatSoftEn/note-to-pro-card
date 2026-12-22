import { Layers, NotebookPen, Palette, SquareLibrary } from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  navGroups: [
    {
      title: 'สมุดการ์ด',
      items: [
        { title: 'คลังการ์ด', url: '/cards', icon: SquareLibrary },
        { title: 'โน้ตของฉัน', url: '/notes', icon: NotebookPen },
        { title: 'เด็คของฉัน', url: '/decks', icon: Layers },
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
