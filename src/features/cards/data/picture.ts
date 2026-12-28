const BUCKET = '/storage/v1/object/public/card-pictures/'

/**
 * The 360 px copy of a picture in our own storage, about a third of the size of
 * the 600 px one. Null for pictures of other sites, which have no small copy.
 */
export function smallPicture(url: string | null | undefined): string | null {
  return url?.includes(BUCKET) ? url.replace(BUCKET, `${BUCKET}small/`) : null
}

const ownPicture = (name: string) =>
  `${import.meta.env.VITE_SUPABASE_URL ?? ''}${BUCKET}${name}.webp`

/** The DON!! card, 365 by 510 with clear corners. It has no number. */
export const DON_PICTURE = ownPicture('DON')
/** The back of a deck card, 600 by 838 with clear corners. */
export const BACK_PICTURE = ownPicture('BACK')
