import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { idbDelete, idbGet, idbSet } from './idb'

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
    onSuccess: (photo) => queryClient.setQueryData(photoKey(cardId), photo),
  })
}
