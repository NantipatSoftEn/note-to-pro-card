import { useMemo } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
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
import { ValueIcon } from '@/features/cards/components/value-icon'
import { type Card } from '@/features/cards/data/card'
import { countValues, type FacetKey, FACETS, facetText } from '../data/facets'
import { pill } from './pill'

/** A round button that opens a list where several values can be picked. */
export function FacetFilter({
  name,
  cards,
  value,
  onChange,
}: {
  name: FacetKey
  cards: Card[]
  value: string[]
  onChange: (value: string[]) => void
}) {
  const options = useMemo(
    () => [
      ...countValues(
        cards.map((card) => ({ card, copies: 1 })),
        name
      ),
    ],
    [cards, name]
  )
  const { label } = FACETS[name]
  if (options.length === 0) return null

  return (
    <Popover>
      <PopoverTrigger
        className={pill(value.length > 0)}
        aria-label={
          value.length > 0 ? `${label} เลือกแล้ว ${value.length}` : label
        }
      >
        {label}
        {value.length > 0 && (
          <span className='grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground'>
            {value.length}
          </span>
        )}
        <ChevronDown className='size-3.5! opacity-70' />
      </PopoverTrigger>
      <PopoverContent className='w-64 p-0' align='start'>
        <Command>
          {options.length > 12 && (
            <CommandInput placeholder={`ค้นหา${label}`} />
          )}
          <CommandList>
            <CommandEmpty>ไม่พบตัวเลือกนี้</CommandEmpty>
            <CommandGroup>
              {options.map(([option, count]) => {
                const picked = value.includes(option)
                const text = facetText(name, option)
                return (
                  <CommandItem
                    key={option}
                    value={option}
                    keywords={[text]}
                    onSelect={() =>
                      onChange(
                        picked
                          ? value.filter((other) => other !== option)
                          : [...value, option]
                      )
                    }
                  >
                    <Check className={cn(!picked && 'invisible')} />
                    <ValueIcon kind={name} value={option} />
                    <span className='min-w-0 flex-1'>
                      {text}
                      {name === 'trait' && (
                        <span className='block text-xs text-muted-foreground'>
                          {option}
                        </span>
                      )}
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
      </PopoverContent>
    </Popover>
  )
}
