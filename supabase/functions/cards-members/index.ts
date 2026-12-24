// Creates the accounts of members and resets their passwords, for the owner of
// the site only. Changing other people's accounts needs the secret key, which
// must not reach the browser.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0'

const START_PASSWORD = '1234567'

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
}

const reply = (result: string, status = 200) =>
  Response.json({ result }, { status, headers })

function connect(key: string, authorization?: string) {
  return createClient(Deno.env.get('SUPABASE_URL')!, key, {
    db: { schema: 'cards' },
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: authorization ? { authorization } : {} },
  })
}

function secretKey(): string {
  const keys = Deno.env.get('SUPABASE_SECRET_KEYS')
  return (
    (keys && JSON.parse(keys).default) ||
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  )
}

async function handle(request: Request): Promise<Response> {
  const caller = connect(
    request.headers.get('apikey') ?? '',
    request.headers.get('authorization') ?? ''
  )
  const { data: isOwner } = await caller.rpc('is_owner')
  if (isOwner !== true) return reply('not-owner', 403)

  const { action, email: text } = await request.json().catch(() => ({}))
  if (typeof text !== 'string' || !text.includes('@'))
    return reply('bad-request', 400)
  const email = text.trim().toLowerCase()

  const admin = connect(secretKey())
  const found = await admin.rpc('find_account', { address: email })
  if (found.error) throw found.error
  const account = found.data[0] as { id: string; is_ours: boolean } | undefined

  // Accounts of the other app in this project are never changed from here.
  if (account && !account.is_ours) return reply('taken', 409)

  if (action === 'add') {
    if (!account) {
      const { error } = await admin.auth.admin.createUser({
        email,
        password: START_PASSWORD,
        email_confirm: true,
        app_metadata: { cards_member: true },
      })
      if (error) throw error
    }
    const { error } = await admin
      .from('members')
      .upsert({ email }, { onConflict: 'email', ignoreDuplicates: true })
    if (error) throw error
    return reply(account ? 'restored' : 'created')
  }

  if (action === 'reset') {
    if (!account) return reply('no-account', 404)
    const { error } = await admin.auth.admin.updateUserById(account.id, {
      password: START_PASSWORD,
    })
    if (error) throw error
    return reply('reset')
  }

  return reply('bad-request', 400)
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers })
  try {
    return await handle(request)
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error(error)
    return reply('failed', 500)
  }
})
