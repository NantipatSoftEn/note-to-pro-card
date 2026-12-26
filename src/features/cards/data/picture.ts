const BUCKET = '/storage/v1/object/public/card-pictures/'

/**
 * The 360 px copy of a picture in our own storage, about a third of the size of
 * the 600 px one. Null for pictures of other sites, which have no small copy.
 */
export function smallPicture(url: string | null | undefined): string | null {
  return url?.includes(BUCKET) ? url.replace(BUCKET, `${BUCKET}small/`) : null
}
