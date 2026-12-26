/**
 * The page of a shared article, on Vercel. LINE and Facebook read a page without
 * running it, so the title and cover card must be in the HTML that they get.
 * The browser gets the same page and shows the article as usual.
 */

type Preview = { title: string; summary: string; cover_url: string | null }

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
}
const escape = (text: string) => text.replace(/[&<>"]/g, (c) => ENTITIES[c])

/** Puts the preview of an article in the place of the site's own. */
export function withPreview(html: string, article: Preview): string {
  const tag = (property: string, content: string) =>
    `<meta property="${property}" content="${escape(content)}" />`
  const summary = article.summary || 'บทความบน Note to Pro Card'
  const tags = [
    `<title>${escape(article.title)}</title>`,
    `<meta name="description" content="${escape(summary)}" />`,
    tag('og:type', 'article'),
    tag('og:site_name', 'Note to Pro Card'),
    tag('og:title', article.title),
    tag('og:description', summary),
    ...(article.cover_url ? [tag('og:image', article.cover_url)] : []),
    tag('twitter:card', 'summary'),
  ].join('\n    ')
  return (
    html
      .replace(/<title>[^<]*<\/title>/, '')
      .replace(
        /<meta\s+(?:name="(?:title|description)"|property="(?:og|twitter):[^"]*")[^>]*>/g,
        ''
      )
      // A function, because "$" in a title would mean something in a string.
      .replace('</head>', () => `${tags}\n  </head>`)
  )
}

async function fetchPreview(token: string): Promise<Preview | null> {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return null
  const response = await fetch(`${url}/rest/v1/rpc/shared_article`, {
    method: 'POST',
    headers: {
      apikey: key,
      'Content-Type': 'application/json',
      'Content-Profile': 'cards',
    },
    body: JSON.stringify({ share_token: token }),
    signal: AbortSignal.timeout(3000),
  })
  return response.ok ? ((await response.json()) as Preview | null) : null
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const token = url.searchParams.get('token') ?? ''
  const [page, article] = await Promise.all([
    // The cookie opens preview deployments, which only the team can see.
    fetch(new URL('/index.html', url), {
      headers: { cookie: request.headers.get('cookie') ?? '' },
    }),
    // Without a preview the page still works.
    fetchPreview(token).catch(() => null),
  ])
  if (!page.ok) return new Response('Page not available', { status: 502 })
  const html = await page.text()
  return new Response(article ? withPreview(html, article) : html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  })
}
