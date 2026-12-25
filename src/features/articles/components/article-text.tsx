import { type ComponentProps } from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { CardFace } from '@/features/cards/components/card-face'
import { CardHover } from '@/features/cards/components/card-hover'
import { type Card } from '@/features/cards/data/card'

const CARD_ID = /^[A-Z]+\d*-\d+$/

/** A card of the catalog, with how many of it when the text gives a number. */
function ArticleCard({
  id,
  count,
  card,
}: {
  id: string
  count: string
  card: Card | undefined
}) {
  if (!card)
    return (
      <span className='me-2 inline-block rounded border px-2 py-1 text-sm text-muted-foreground'>
        {id}
      </span>
    )
  return (
    <span className='me-3 mb-3 inline-block w-28 align-top sm:w-36'>
      <CardHover card={card}>
        {/* A button, so that the keyboard can open the Thai card too. */}
        <button type='button' className='block w-full'>
          <CardFace card={card} />
        </button>
      </CardHover>
      {/^\d+$/.test(count) && (
        <span className='mt-1 block text-center text-sm font-semibold tabular-nums'>
          ×{count}
        </span>
      )}
    </span>
  )
}

const elements: Components = {
  h1: (props) => <h2 {...clean(props)} className='mt-10 text-2xl font-bold' />,
  h2: (props) => <h2 {...clean(props)} className='mt-10 text-2xl font-bold' />,
  h3: (props) => (
    <h3 {...clean(props)} className='mt-8 text-xl font-semibold' />
  ),
  h4: (props) => (
    <h4 {...clean(props)} className='mt-6 text-lg font-semibold' />
  ),
  // Card pictures render blocks, which a paragraph can't hold.
  p: (props) => <div {...clean(props)} className='mt-4' />,
  ul: (props) => (
    <ul {...clean(props)} className='mt-4 list-disc space-y-1 ps-6' />
  ),
  ol: (props) => (
    <ol {...clean(props)} className='mt-4 list-decimal space-y-1 ps-6' />
  ),
  blockquote: (props) => (
    <blockquote
      {...clean(props)}
      className='mt-4 border-s-4 ps-4 text-muted-foreground'
    />
  ),
  a: (props) => (
    <a
      {...clean(props)}
      target='_blank'
      rel='noreferrer'
      className='underline underline-offset-4'
    />
  ),
  hr: () => <hr className='my-8' />,
  table: (props) => (
    <div className='mt-4 overflow-x-auto'>
      <table {...clean(props)} className='w-full text-start' />
    </div>
  ),
  th: (props) => (
    <th {...clean(props)} className='border-b p-2 text-start font-semibold' />
  ),
  td: (props) => <td {...clean(props)} className='border-b p-2' />,
}

/** The props for the page, without the parsed node that comes with them. */
function clean<T extends { node?: unknown }>({
  node: _node,
  ...props
}: T): Omit<T, 'node'> {
  return props
}

/**
 * Article text in Markdown. A picture whose address is a card number shows the
 * card, such as `![](OP09-093)`, or `![4](OP09-093)` for four of it.
 */
export function ArticleText({
  text,
  byId,
}: {
  text: string
  byId: Map<string, Card>
}) {
  return (
    <div className='leading-8 wrap-anywhere [&>:first-child]:mt-0'>
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          ...elements,
          img: ({ src, alt }: ComponentProps<'img'>) =>
            typeof src === 'string' && CARD_ID.test(src) ? (
              <ArticleCard id={src} count={alt ?? ''} card={byId.get(src)} />
            ) : (
              <img
                src={src}
                alt={alt ?? ''}
                loading='lazy'
                className='rounded-lg border'
              />
            ),
        }}
      >
        {text}
      </Markdown>
    </div>
  )
}
