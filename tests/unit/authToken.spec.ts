import { describe, expect, it } from 'vitest'
import { toAuthorizationHeader } from '@/utils/authToken'

describe('toAuthorizationHeader', () => {
  it('adds the Bearer scheme to a raw access token', () => {
    expect(toAuthorizationHeader('signed-token')).toBe('Bearer signed-token')
  })

  it('does not duplicate an existing Bearer scheme', () => {
    expect(toAuthorizationHeader('Bearer signed-token')).toBe('Bearer signed-token')
  })
})
