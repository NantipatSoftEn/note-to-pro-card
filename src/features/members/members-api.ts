import { z } from 'zod'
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

export async function addMember(email: string) {
  const { error } = await client().from('members').insert({ email })
  if (error) throw error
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
