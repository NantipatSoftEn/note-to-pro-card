import { getRouteApi, Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/features/cards/components/page-header'
import { DeckEditor } from './deck-builder'
import { DeckGoneError } from './shared-decks-api'
import { useSharedDeck } from './use-shared-decks'

const route = getRouteApi('/_authenticated/decks/everyone/$deckId')

/** The deck builder for a deck that all members edit. */
export function SharedDeckBuilder() {
  const { deckId } = route.useParams()
  const { combo } = route.useSearch()
  const deck = useSharedDeck(deckId)
  // Data that was read once stays when a later read fails, so that nobody
  // loses unsaved changes to a deck that was deleted meanwhile.
  if (deck.data)
    return (
      <DeckEditor
        key={deckId}
        saved={deck.data}
        shared={deck.data}
        openCombo={combo}
      />
    )
  return (
    <>
      <PageHeader />
      <Main>
        {deck.isPending ? (
          <p role='status' className='text-sm text-muted-foreground'>
            กำลังโหลดเด็ค
          </p>
        ) : deck.error instanceof DeckGoneError ? (
          <p className='py-12 text-center'>
            ไม่พบเด็คนี้ อาจมีคนลบไปแล้ว{' '}
            <Link to='/decks' className='underline'>
              กลับไปหน้าเด็ค
            </Link>
          </p>
        ) : (
          <div role='alert' className='flex items-center gap-3 text-sm'>
            โหลดเด็คไม่สำเร็จ
            <Button
              size='sm'
              variant='outline'
              onClick={() => void deck.refetch()}
            >
              ลองใหม่
            </Button>
          </div>
        )}
      </Main>
    </>
  )
}
