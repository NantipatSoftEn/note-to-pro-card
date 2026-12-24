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
import { effectKindLabel, effectKinds } from '../data/effect-kinds'
import { knownTraits, thaiTraits } from '../data/thai'
import { ValueIcon } from './value-icon'

type FilterProps = {
  cards: Card[]
  value: string[]
  onChange: (value: string[]) => void
}

/** Picks types such as "Navy". Cards with any picked type are shown. */
export function TraitFilter(props: FilterProps) {
  return (
    <MultiFilter
      {...props}
      kind='trait'
      label='เผ่า'
      placeholder='ค้นหาเผ่าไทยหรืออังกฤษ'
      valuesOf={traitsOf}
      textOf={traitText}
      showValue
    />
  )
}

/** Picks what an effect does. Cards that do any picked thing are shown. */
export function EffectFilter(props: FilterProps) {
  return (
    <MultiFilter
      {...props}
      kind='effect'
      label='เอฟเฟกต์'
      placeholder='ค้นหาเอฟเฟกต์'
      valuesOf={effectKinds}
      textOf={effectKindLabel}
    />
  )
}

const traitsOf = (card: Card) => knownTraits(card.traits)
const traitText = (trait: string) => thaiTraits(trait) ?? trait

function MultiFilter({
  cards,
  value,
  onChange,
  kind,
  label,
  placeholder,
  valuesOf,
  textOf,
  showValue = false,
}: FilterProps & {
  /** Which icons the values have. */
  kind: 'trait' | 'effect'
  label: string
  placeholder: string
  valuesOf: (card: Card) => string[]
  textOf: (value: string) => string
  /** Shows the value itself under its text. */
  showValue?: boolean
}) {
  const options = useMemo(() => {
    const counts = new Map<string, number>()
    for (const card of cards)
      for (const option of valuesOf(card))
        counts.set(option, (counts.get(option) ?? 0) + 1)
    return [...counts]
      .map(([option, count]) => ({ option, count, text: textOf(option) }))
      .sort((a, b) => b.count - a.count || a.option.localeCompare(b.option))
  }, [cards, valuesOf, textOf])

  const summary =
    value.length === 0
      ? `${label}: ทั้งหมด`
      : value.length === 1
        ? textOf(value[0])
        : `${label}: ${value.length} อย่าง`

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant='outline'
          aria-label={`กรองตาม${label} ${summary}`}
          className='max-w-56 justify-between px-3 font-normal'
        >
          {value.length === 1 && <ValueIcon kind={kind} value={value[0]} />}
          <span className='truncate'>{summary}</span>
          <ChevronDown className='opacity-50' />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-72 p-0' align='start'>
        <Command>
          <CommandInput placeholder={placeholder} />
          <CommandList>
            <CommandEmpty>ไม่พบตัวเลือกนี้</CommandEmpty>
            <CommandGroup>
              {options.map(({ option, text, count }) => {
                const picked = value.includes(option)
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
                    <ValueIcon kind={kind} value={option} />
                    <span className='min-w-0 flex-1'>
                      {text}
                      {showValue && (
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
        {value.length > 0 && (
          <div className='border-t p-1'>
            <Button
              variant='ghost'
              size='sm'
              className='w-full'
              onClick={() => onChange([])}
            >
              ล้าง{label}ที่เลือก
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
