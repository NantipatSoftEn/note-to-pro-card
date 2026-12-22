// Refreshes src/features/cards/data/effects.json, the English effect text by
// card number, from optcgapi.com. Run it when a new set comes out:
//   node scripts/update-effects.mjs
import { readFile, writeFile } from 'node:fs/promises'

const API_URL = 'https://optcgapi.com/api'
const FILE = new URL('../src/features/cards/data/effects.json', import.meta.url)

// The first printing of these cards has misprints, so another printing is used.
const PREFERRED_SOURCE = {
  'OP06-021': 'sets/EB-02',
  'OP07-097': 'sets/EB-02',
  'P-090': 'allPromos',
  'ST11-004': 'allPromos',
}

async function getList(path) {
  const response = await fetch(`${API_URL}/${path}/`)
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  return response.json()
}

const sets = await getList('allSets')
// The first printing of a card number wins, so promos come last.
const paths = [
  ...sets.map((set) => `sets/${set.set_id}`),
  'allSTCards',
  'allPromos',
]
const found = {}
for (const path of paths) {
  for (const card of await getList(path)) {
    // Some promos carry a printing suffix, such as P-029_r1.
    const id = card.card_set_id?.split('_')[0]
    if (!id || id in found || card.card_type === 'DON!!') continue
    if ((PREFERRED_SOURCE[id] ?? path) !== path) continue
    const text = card.card_text ?? ''
    found[id] =
      text === 'NULL'
        ? ''
        : text
            .replace(/\s*This card has been officially errata'd\.?/gi, '')
            .replace(/\s*Disclaimer:[\s\S]*$/i, '')
            .trim()
  }
}

// Cards the API no longer lists keep their text.
const old = JSON.parse(await readFile(FILE, 'utf8').catch(() => '{}'))
const effects = Object.fromEntries(
  Object.entries({ ...old, ...found }).sort(([a], [b]) => (a < b ? -1 : 1))
)
await writeFile(FILE, `${JSON.stringify(effects, null, 2)}\n`)
console.log(`${Object.keys(effects).length} cards`)
