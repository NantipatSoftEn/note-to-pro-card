import names from './names.json'
import traits from './traits.json'

/** Punctuation and capitals differ between printings of the same card. */
const nameKey = (name: string) =>
  name
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

const byName = new Map(
  Object.entries(names).map(([name, thai]) => [nameKey(name), thai])
)
const byTrait = new Map(
  Object.entries(traits).map(([trait, thai]) => [trait.toLowerCase(), thai])
)

/** The Thai name of a card, or null when there is none. */
export function thaiName(name: string): string | null {
  const known = byName.get(nameKey(name))
  if (known) return known
  // "Shachi & Penguin" is one card with two names.
  const parts = name.split(' & ')
  if (parts.length < 2) return null
  const thai = parts.map((part) => byName.get(nameKey(part)))
  return thai.every(Boolean) ? thai.join(' & ') : null
}

/** Whether the text is a type such as "Navy", and not a card name. */
export const isTrait = (text: string) => byTrait.has(text.toLowerCase())

/**
 * The Thai types of a card. Some cards list their types without a separator, as
 * in "Animal Straw Hat Crew", so the longest known type is taken each time.
 */
export function thaiTraits(text: string): string | null {
  const found: string[] = []
  for (const part of text.split('/')) {
    const words = part.replace(/\\/g, ' ').split(/\s+/).filter(Boolean)
    for (let start = 0; start < words.length; ) {
      let end = words.length
      while (
        end > start &&
        !byTrait.has(words.slice(start, end).join(' ').toLowerCase())
      )
        end--
      if (end === start) {
        // An unknown word stays as it is.
        found.push(words[start])
        start++
      } else {
        found.push(
          byTrait.get(words.slice(start, end).join(' ').toLowerCase())!
        )
        start = end
      }
    }
  }
  const thai = found.join(' / ')
  return /[\u0E00-\u0E7F]/.test(thai) ? thai : null
}
