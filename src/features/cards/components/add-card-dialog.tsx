import { type SubmitEvent, useState } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useCollection } from '@/stores/collection-store'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  CARD_COLORS,
  CARD_TYPES,
  type CardType,
  colorLabel,
  typeLabel,
} from '../data/card'

const NUMBERS = [
  ['cost', 'คอสต์'],
  ['power', 'พลัง'],
  ['counter', 'เคาน์เตอร์'],
  ['life', 'ไลฟ์ (ลีดเดอร์)'],
] as const

/** Lets the user add a card that the card API does not have yet. */
export function AddCardDialog() {
  const saveCustomCard = useCollection((state) => state.saveCustomCard)
  const [open, setOpen] = useState(false)
  const [type, setType] = useState<CardType>('Character')

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name) ?? '').trim()
    const number = (name: string) => (text(name) ? Number(text(name)) : null)
    const colors = CARD_COLORS.filter((color) => form.has(color))
    if (colors.length === 0) {
      toast.error('เลือกสีอย่างน้อย 1 สี')
      return
    }
    const id = text('id').toUpperCase()
    saveCustomCard({
      id,
      name: text('name'),
      type,
      colors,
      cost: number('cost'),
      power: number('power'),
      counter: number('counter'),
      life: number('life'),
      attribute: '',
      traits: text('traits'),
      rarity: '',
      setId: id.split('-')[0],
      setName: 'เพิ่มเอง',
      effect: text('effect'),
    })
    toast.success(`เพิ่ม ${id} แล้ว`)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant='outline'>
          <Plus /> เพิ่มการ์ดเอง
        </Button>
      </DialogTrigger>
      <DialogContent className='max-h-[90svh] overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>เพิ่มการ์ดเอง</DialogTitle>
          <DialogDescription>
            สำหรับการ์ดชุดใหม่ที่ยังไม่มีในคลัง
          </DialogDescription>
        </DialogHeader>
        <form
          id='add-card'
          className='grid grid-cols-2 gap-4'
          onSubmit={submit}
        >
          <div className='space-y-2'>
            <Label htmlFor='add-id'>รหัสการ์ด</Label>
            <Input
              id='add-id'
              name='id'
              required
              pattern='[A-Za-z]+[0-9]*-[0-9]+'
              title='เช่น OP19-001'
              placeholder='OP19-001'
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='add-type'>ชนิด</Label>
            <Select
              value={type}
              onValueChange={(value) => setType(value as CardType)}
            >
              <SelectTrigger id='add-type' className='w-full'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CARD_TYPES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {typeLabel[option]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className='col-span-2 space-y-2'>
            <Label htmlFor='add-name'>ชื่อการ์ด</Label>
            <Input id='add-name' name='name' required />
          </div>
          <fieldset className='col-span-2 flex flex-wrap gap-4'>
            <legend className='mb-2 text-sm font-medium'>สี</legend>
            {CARD_COLORS.map((color) => (
              <Label key={color} className='font-normal'>
                <Checkbox name={color} /> {colorLabel[color]}
              </Label>
            ))}
          </fieldset>
          {NUMBERS.map(([name, label]) => (
            <div key={name} className='space-y-2'>
              <Label htmlFor={`add-${name}`}>{label}</Label>
              <Input id={`add-${name}`} name={name} type='number' min={0} />
            </div>
          ))}
          <div className='col-span-2 space-y-2'>
            <Label htmlFor='add-traits'>ประเภท</Label>
            <Input id='add-traits' name='traits' placeholder='Straw Hat Crew' />
          </div>
          <div className='col-span-2 space-y-2'>
            <Label htmlFor='add-effect'>เอฟเฟกต์ (ภาษาอังกฤษจะแปลให้)</Label>
            <Textarea id='add-effect' name='effect' rows={3} />
          </div>
        </form>
        <DialogFooter>
          <Button type='submit' form='add-card'>
            เพิ่มการ์ด
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
