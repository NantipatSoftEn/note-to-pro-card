import { cn } from '@/lib/utils'

/** Round buttons of the deck builder. An active one has the blue outline. */
export const pill = (active = false, className?: string) =>
  cn(
    'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-4',
    active
      ? 'border-primary bg-primary/10 text-foreground'
      : 'border-border text-muted-foreground hover:border-primary/60 hover:text-foreground',
    className
  )

export const dangerPill =
  'inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs whitespace-nowrap text-destructive transition-colors outline-none hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45'

/** Buttons with a thick lower edge that sink when pressed. */
export const raised = (primary = false) =>
  cn(
    'inline-flex h-9 items-center justify-center rounded-xl px-4 text-sm font-extrabold whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    'transition enabled:shadow-[0_4px_0_var(--raised-lip),0_6px_14px_#0a1a2e24] enabled:hover:-translate-y-0.5 enabled:active:translate-y-0.5',
    'disabled:translate-y-1 disabled:cursor-not-allowed disabled:border disabled:border-dashed disabled:bg-muted disabled:text-muted-foreground/70',
    primary
      ? '[--raised-lip:var(--deck-action-lip)] enabled:bg-(--deck-action) enabled:text-(--deck-action-foreground)'
      : '[--raised-lip:var(--deck-secondary-lip)] enabled:bg-secondary enabled:text-secondary-foreground'
  )
