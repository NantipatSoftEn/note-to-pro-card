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
 * The types of a card as written, longest known type first. Some cards list
 * them without a separator, as in "Animal Straw Hat Crew". Unknown words stay
 * as they are.
 */
function splitTraits(text: string): string[] {
  const found: string[] = []
  for (const part of text.split('/')) {
    const words = part.replace(/\\/g, ' ').split(/\s+/).filter(Boolean)
    for (let start = 0; start < words.length; ) {
      let end = words.length
      while (end > start + 1 && !isTrait(words.slice(start, end).join(' ')))
        end--
      found.push(words.slice(start, end).join(' '))
      start = end
    }
  }
  return found
}

/** The Thai types of a card. */
export function thaiTraits(text: string): string | null {
  const thai = splitTraits(text)
    .map((trait) => byTrait.get(trait.toLowerCase()) ?? trait)
    .join(' / ')
  return /[\u0E00-\u0E7F]/.test(thai) ? thai : null
}

// Two spellings of one type share their Thai name, so they count as one type.
const traitByThai = new Map<string, string>()
for (const [trait, thai] of Object.entries(traits)) {
  if (!traitByThai.has(thai)) traitByThai.set(thai, trait)
}

/** The known types of a card, in English and spelled one way. */
export function knownTraits(text: string): string[] {
  const known = splitTraits(text).flatMap((trait) => {
    const thai = byTrait.get(trait.toLowerCase())
    return thai ? [traitByThai.get(thai)!] : []
  })
  return [...new Set(known)]
}
