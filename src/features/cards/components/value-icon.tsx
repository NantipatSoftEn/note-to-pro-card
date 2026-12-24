import { createElement } from 'react'
import {
  Anchor,
  ArchiveRestore,
  ArrowDownToLine,
  Axe,
  BadgeMinus,
  BadgePlus,
  Ban,
  BatteryCharging,
  BatteryPlus,
  Cake,
  Candy,
  Castle,
  Cloud,
  Coins,
  Crosshair,
  Crown,
  Dna,
  Drama,
  Eye,
  FishSymbol,
  Flag,
  Flame,
  FlaskConical,
  Ghost,
  HandCoins,
  HatGlasses,
  Heart,
  HeartCrack,
  HeartPlus,
  Landmark,
  Layers,
  Link,
  ListOrdered,
  Lock,
  type LucideIcon,
  Moon,
  Mountain,
  Music,
  PawPrint,
  Play,
  RotateCcw,
  Scroll,
  Search,
  Shield,
  ShieldBan,
  ShieldCheck,
  Shovel,
  Skull,
  Snowflake,
  Star,
  Sun,
  Sword,
  Swords,
  Tag,
  Trash,
  Trash2,
  TreePalm,
  TrendingDown,
  TrendingUp,
  Undo2,
  Wrench,
  ZapOff,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { type CardColor, colorHex } from '../data/card'
import { type EffectKind } from '../data/effect-kinds'

const EFFECT_ICONS: Record<EffectKind, LucideIcon> = {
  draw: Layers,
  search: Search,
  deckLook: ListOrdered,
  discard: Trash2,
  mill: Shovel,
  salvage: ArchiveRestore,
  play: Play,
  ko: Skull,
  trash: Trash,
  bottom: ArrowDownToLine,
  bounce: Undo2,
  toLife: Heart,
  minusPower: TrendingDown,
  minusCost: BadgeMinus,
  plusPower: TrendingUp,
  plusCost: BadgePlus,
  cheaper: Tag,
  rest: Moon,
  freeze: Snowflake,
  noAttack: Ban,
  noBlock: ShieldBan,
  attackActive: Crosshair,
  negate: ZapOff,
  protect: ShieldCheck,
  stand: Sun,
  donActive: BatteryCharging,
  donAdd: BatteryPlus,
  donReturn: RotateCcw,
  donGive: Link,
  lifeAdd: HeartPlus,
  lifeTake: HandCoins,
  lifeTrash: HeartCrack,
  lifeLook: Eye,
}

/** The first match wins, so groups with a sign of their own come first. */
const TRAIT_ICONS: [RegExp, LucideIcon][] = [
  [/straw hat|film|odyssey/i, Star],
  [/navy|admiral|sword|seraphim/i, Anchor],
  [/revolutionary/i, Flame],
  [/fish|merfolk|neptunian|arlong|sun pirates/i, FishSymbol],
  [/heart pirates/i, Heart],
  [/big mom|homies/i, Cake],
  [/animal|mink|beast|foxy|black cat/i, PawPrint],
  [/smile/i, Candy],
  [/four emperors|king of the pirates|roger|celestial|elders/i, Crown],
  [/seven warlords|supernovas|rocks/i, Swords],
  [/wano|kouzuki|akazaya|kurozumi|frost moon/i, Sword],
  [/giant|elbaph/i, Axe],
  [/sky island|shandian|lunarian|flying|the moon/i, Cloud],
  [/thriller|muggy|cindry/i, Ghost],
  [/egghead|scientist|punk hazard|weapon|germa|vinsmoke/i, FlaskConical],
  [/^(former )?cp\d|baroque|world government|holy knights/i, HatGlasses],
  [/impel down|jailer/i, Lock],
  [/water seven|franky|galley|shipbuilding|mecha/i, Wrench],
  [/drum/i, Snowflake],
  [/music|on-air|rumbar/i, Music],
  [/dressrosa|donquixote|tontatta|beautiful|buggy|cross guild/i, Drama],
  [/grantesoro|treasure/i, Coins],
  [/ohara|journalist/i, Scroll],
  [/bandit/i, Mountain],
  [/monsters|alchemi|botanist|sprite/i, Dna],
  [/alabasta|kingdom|mary geoise/i, Castle],
  [/pirate|crew|fleet|allies|club/i, Flag],
  [/island|sea|blue|village|lily|jaya|archipelago|land/i, TreePalm],
  [/army|vassals/i, Shield],
]

const traitIcon = (trait: string): LucideIcon =>
  TRAIT_ICONS.find(([pattern]) => pattern.test(trait))?.[1] ?? Landmark

/** A small sign before the text of a color, a type or an effect. */
export function ValueIcon({
  kind,
  value,
  className,
}: {
  kind: string
  value: string
  className?: string
}) {
  if (kind === 'color')
    return (
      <span
        aria-hidden
        className={cn(
          'inline-block size-3 shrink-0 rounded-full ring-1 ring-border',
          className
        )}
        style={{ background: colorHex[value as CardColor] }}
      />
    )
  const icon =
    kind === 'effect'
      ? EFFECT_ICONS[value as EffectKind]
      : kind === 'trait'
        ? traitIcon(value)
        : null
  return (
    icon &&
    createElement(icon, {
      'aria-hidden': true,
      className: cn('size-4 shrink-0', className),
    })
  )
}
