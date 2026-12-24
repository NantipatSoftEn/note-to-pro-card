import { type ReactNode, useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useIsMobile } from '@/hooks/use-mobile'
import { Popover, PopoverAnchor, PopoverContent } from '@/components/ui/popover'

/** The least of a panel that shows beside a card low on the screen. */
const EDGE = 80

/**
 * Details beside a card on the board, or at the bottom of a small screen. The
 * board stays usable, so that a tap on it can pick a target.
 */
export function FloatingPanel({
  pieceId,
  label,
  onClose,
  children,
}: {
  /** The `data-piece` of the element to open beside. */
  pieceId: string
  label: string
  onClose?: () => void
  children: ReactNode
}) {
  const isMobile = useIsMobile()
  useEffect(() => {
    // Brings the card out from under the panel at the bottom.
    if (isMobile)
      document
        .querySelector(`[data-piece="${CSS.escape(pieceId)}"]`)
        ?.scrollIntoView({ block: 'nearest' })
  }, [isMobile, pieceId])
  const anchor = useMemo(
    () => ({
      current: {
        // Looked up each time, because a card moves about the board.
        getBoundingClientRect: () => {
          const rect = document
            .querySelector(`[data-piece="${CSS.escape(pieceId)}"]`)
            ?.getBoundingClientRect()
          const { innerWidth, innerHeight } = window
          if (!rect) return new DOMRect(innerWidth / 2, innerHeight / 2)
          // The panel stays on the screen when its card is scrolled away.
          const top = Math.min(Math.max(rect.top, 0), innerHeight - EDGE)
          return new DOMRect(rect.left, top, rect.width, rect.height)
        },
      },
    }),
    [pieceId]
  )
  if (isMobile)
    return createPortal(
      <div
        role='dialog'
        aria-label={label}
        className='fixed inset-x-0 bottom-0 z-40 max-h-[48svh] overflow-y-auto rounded-t-xl border-t bg-popover p-4 text-popover-foreground shadow-[0_-8px_24px_rgb(0_0_0/0.2)]'
      >
        {children}
      </div>,
      document.body
    )
  return (
    <Popover key={pieceId} open onOpenChange={(open) => !open && onClose?.()}>
      <PopoverAnchor virtualRef={anchor} />
      <PopoverContent
        aria-label={label}
        side='right'
        align='start'
        sideOffset={10}
        collisionPadding={8}
        updatePositionStrategy='always'
        className='max-h-[min(30rem,var(--radix-popover-content-available-height))] w-80 overflow-y-auto shadow-xl'
        onInteractOutside={(event) => event.preventDefault()}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}
