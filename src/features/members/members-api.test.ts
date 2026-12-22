import { describe, expect, it } from 'vitest'
import { toMemberEmail } from './members-api'

describe('toMemberEmail', () => {
  it('stores addresses in lower case without spaces around them', () => {
    expect(toMemberEmail('  Name@Example.COM ')).toBe('name@example.com')
  })

  it('refuses text that is not one address', () => {
    expect(toMemberEmail('')).toBeNull()
    expect(toMemberEmail('name')).toBeNull()
    expect(toMemberEmail('a@example.com, b@example.com')).toBeNull()
  })
})
