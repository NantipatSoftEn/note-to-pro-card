import { useMemo } from 'react'
import { usePhotoIds } from '../lib/photos'
import { type Card, type MissingCards } from './card'
import { explainEffect } from './effect-thai'

/** Whether some of the effect is unknown or still in English. */
export const lacksThaiEffect = (effect: string | null): boolean =>
  effect === null ||
  explainEffect(effect).some((block) =>
    block.lines.some((line) => !line.translated)
  )

const NONE: MissingCards = { picture: new Set(), thaiEffect: new Set() }

/** Finds the cards that lack a picture or a Thai effect, when enabled. */
export function useMissingCards(cards: Card[], enabled: boolean): MissingCards {
  const photoIds = usePhotoIds()
  const thaiEffect = useMemo(
    () =>
      enabled
        ? idsOf(cards.filter((card) => lacksThaiEffect(card.effect)))
        : NONE.thaiEffect,
    [cards, enabled]
  )
  const picture = useMemo(() => {
    if (!enabled) return NONE.picture
    const photos = new Set(photoIds)
    return idsOf(cards.filter((card) => !card.imageUrl && !photos.has(card.id)))
  }, [cards, enabled, photoIds])
  return useMemo(() => ({ picture, thaiEffect }), [picture, thaiEffect])
}

const idsOf = (cards: Card[]) => new Set(cards.map((card) => card.id))
