import { useMemo } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { type Card } from '../data/card'
import { knownTraits, thaiTraits } from '../data/thai'

/** Picks types such as "Navy". Cards with any picked type are shown. */
export function TraitFilter({
  cards,
  value,
  onChange,
}: {
  cards: Card[]
  value: string[]
  onChange: (value: string[]) => void
}) {
  const options = useMemo(() => {
    const counts = new Map<string, number>()
    for (const card of cards)
      for (const trait of knownTraits(card.traits))
        counts.set(trait, (counts.get(trait) ?? 0) + 1)
    return [...counts]
      .map(([trait, count]) => ({
        trait,
        count,
        thai: thaiTraits(trait) ?? trait,
      }))
      .sort((a, b) => b.count - a.count || a.trait.localeCompare(b.trait))
  }, [cards])

  const text =
    value.length === 0
      ? 'เผ่า: ทั้งหมด'
      : value.length === 1
        ? (thaiTraits(value[0]) ?? value[0])
        : `เผ่า: ${value.length} เผ่า`

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          aria-label={`กรองตามเผ่า ${text}`}
          className='max-w-56 justify-between px-3 font-normal'
        >
          <span className='truncate'>{text}</span>
          <ChevronDown className='opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-72 p-0' align='start'>
        <Command>
          <CommandInput placeholder='ค้นหาเผ่าไทยหรืออังกฤษ' />
          <CommandList>
            <CommandEmpty>ไม่พบเผ่านี้</CommandEmpty>
            <CommandGroup>
              {options.map(({ trait, thai, count }) => {
                const picked = value.includes(trait)
                return (
                  <CommandItem
                    key={trait}
                    value={trait}
                    keywords={[thai]}
                    onSelect={() =>
                      onChange(
                        picked
                          ? value.filter((other) => other !== trait)
                          : [...value, trait]
                      )
                    }
                  >
                    <Check className={cn(!picked && 'invisible')} />
                    <span className='min-w-0 flex-1'>
                      {thai}
                      <span className='block text-xs text-muted-foreground'>
                        {trait}
                      </span>
                    </span>
                    {picked && <span className='sr-only'>เลือกแล้ว</span>}
                    <span className='text-xs text-muted-foreground tabular-nums'>
                      {count}
                    </span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
        {value.length > 0 && (
          <div className='border-t p-1'>
            <Button
              variant='ghost'
              size='sm'
              className='w-full'
              onClick={() => onChange([])}
            >
              ล้างเผ่าที่เลือก
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
