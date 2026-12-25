import { X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { addTags, MAX_TAGS } from './tags'

const MAX_SUGGESTIONS = 8

/** Tags as the user types them, with the ones already in use to pick from. */
export function TagInput({
  tags,
  text,
  used,
  onChange,
}: {
  tags: string[]
  /** What is typed but not a tag yet. */
  text: string
  used: string[]
  onChange: (tags: string[], text: string) => void
}) {
  const typed = text.trim().replace(/^#/, '').toLowerCase()
  const suggestions = used
    .filter((tag) => !tags.includes(tag) && tag.toLowerCase().includes(typed))
    .slice(0, MAX_SUGGESTIONS)
  const isFull = tags.length >= MAX_TAGS

  return (
    <div className='space-y-2'>
      <Label htmlFor='video-tags'>แท็ก</Label>
      {tags.length > 0 && (
        <ul className='flex flex-wrap gap-2'>
          {tags.map((tag) => (
            <li key={tag}>
              <Badge variant='secondary' className='max-w-full'>
                <span className='truncate'>{tag}</span>
                <button
                  type='button'
                  aria-label={`เอาแท็ก ${tag} ออก`}
                  className='-me-1 rounded-full p-0.5 hover:bg-foreground/10'
                  onClick={() =>
                    onChange(
                      tags.filter((other) => other !== tag),
                      text
                    )
                  }
                >
                  <X className='size-3' />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <Input
        id='video-tags'
        autoComplete='off'
        maxLength={40}
        disabled={isFull}
        placeholder={
          isFull ? `ใส่ได้ ${MAX_TAGS} แท็ก` : 'พิมพ์แล้วกด Enter เช่น สอนเล่น'
        }
        value={text}
        onChange={({ target }) =>
          target.value.includes(',')
            ? onChange(addTags(tags, target.value, used), '')
            : onChange(tags, target.value)
        }
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          // With nothing typed, Enter saves the form as usual.
          if (!text.trim()) return
          event.preventDefault()
          onChange(addTags(tags, text, used), '')
        }}
      />
      {!isFull && suggestions.length > 0 && (
        <div
          role='group'
          aria-label='แท็กที่มีอยู่แล้ว'
          className='flex flex-wrap gap-1'
        >
          {suggestions.map((tag) => (
            <Button
              key={tag}
              type='button'
              size='sm'
              variant='outline'
              className='h-7 max-w-full px-2 text-xs'
              onClick={() => onChange(addTags(tags, tag, used), '')}
            >
              <span className='truncate'>{tag}</span>
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
