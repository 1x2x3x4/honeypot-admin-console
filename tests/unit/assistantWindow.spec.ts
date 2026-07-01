// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

describe('security operations assistant window', () => {
  it('uses the real assistant API and removes demo-only chat controls', () => {
    const source = readFileSync(
      resolve('src/components/core/layouts/art-chat-window/index.vue'),
      'utf8',
    )

    expect(source).toContain('fetchAssistantChat')
    expect(source).toContain('tpot-ai-assistant')
    expect(source).toContain('MAX_MESSAGES = 50')
    expect(source).not.toContain('Paperclip')
    expect(source).not.toContain('Picture')
    expect(source).not.toContain('Art Bot')
  })
})
