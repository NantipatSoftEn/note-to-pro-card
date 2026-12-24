import { z } from 'zod'
import { FunctionsHttpError } from '@supabase/supabase-js'
import { readAll, supabase } from '@/lib/supabase'

export type Member = { email: string; added_at: string; is_owner: boolean }

const emailSchema = z.email()

/** The address as the list stores it, or null when it is not an address. */
export function toMemberEmail(text: string): string | null {
  const email = text.trim().toLowerCase()
  return emailSchema.safeParse(email).success ? email : null
}

function client() {
  if (!supabase) throw new Error('Supabase is not configured')
  return supabase
}

export function fetchMembers(): Promise<Member[]> {
  return readAll<Member>((from, to) =>
    client()
      .from('members')
      .select('email,added_at,is_owner')
      .order('added_at')
      .order('email')
      .range(from, to)
  )
}

/** The password of a new account, set by the cards-members Edge Function. */
export const START_PASSWORD = '1234567'

/** The address belongs to an account that was not made for this site. */
export class EmailTakenError extends Error {}

async function askServer(action: 'add' | 'reset', email: string) {
  const { data, error } = await client().functions.invoke<{ result: string }>(
    'cards-members',
    { body: { action, email } }
  )
  if (error instanceof FunctionsHttpError && error.context.status === 409)
    throw new EmailTakenError()
  if (error) throw error
  return data?.result
}

/** Tells whether the account is new. An old one keeps its password. */
export async function addMember(email: string): Promise<boolean> {
  return (await askServer('add', email)) === 'created'
}

export async function resetPassword(email: string) {
  await askServer('reset', email)
}

export async function removeMember(email: string) {
  const { data, error } = await client()
    .from('members')
    .delete()
    .eq('email', email)
    .select('email')
  if (error) throw error
  // The database skips rows that may not be removed without an error.
  if (data.length === 0) throw new Error('The member was not removed')
}
