import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { idbDelete, idbGet, idbKeys, idbSet } from './idb'

const MAX_WIDTH = 600

/** Shrinks a photo so that many cards fit in the browser's storage. */
async function toDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_WIDTH / bitmap.width)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.85)
}

const photoKey = (cardId: string) => ['card-photo', cardId]

export function useCardPhoto(cardId: string) {
  return useQuery({
    queryKey: photoKey(cardId),
    queryFn: async () => (await idbGet<string>('photos', cardId)) ?? null,
    staleTime: Infinity,
  }).data
}

const PHOTO_IDS = ['card-photo-ids']

/** Numbers of the cards with a photo of the user's own. */
export function usePhotoIds() {
  return useQuery({
    queryKey: PHOTO_IDS,
    queryFn: async () => (await idbKeys('photos')).map(String),
  }).data
}

/** Saves a photo for a card, or removes it when the file is null. */
export function useSavePhoto(cardId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (file: File | null) => {
      if (!file) {
        await idbDelete('photos', cardId)
        return null
      }
      const photo = await toDataUrl(file)
      await idbSet('photos', cardId, photo)
      return photo
    },
    onSuccess: (photo) => {
      queryClient.setQueryData(photoKey(cardId), photo)
      return queryClient.invalidateQueries({ queryKey: PHOTO_IDS })
    },
  })
}

/** Saves photos for several cards. Returns the numbers that failed. */
export function useSavePhotos() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (photos: { cardId: string; file: File }[]) => {
      const failed: string[] = []
      for (const { cardId, file } of photos) {
        try {
          const photo = await toDataUrl(file)
          await idbSet('photos', cardId, photo)
          queryClient.setQueryData(photoKey(cardId), photo)
        } catch {
          failed.push(cardId)
        }
      }
      return failed
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: PHOTO_IDS }),
  })
}

/** Finds a card number in a file name such as "op01-016 nami.jpg". */
export function cardIdFromFileName(
  name: string,
  isCard: (id: string) => boolean
): string | undefined {
  const ids = name.toUpperCase().match(/[A-Z]+\d*[-_ ]\d{3}(?!\d)/g) ?? []
  return ids.map((id) => id.replace(/[_ ]/, '-')).find(isCard)
}
