import { describe, expect, it, vi } from 'vitest'

const axiosHarness = vi.hoisted(() => ({
  post: vi.fn(),
}))

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => ({
      post: axiosHarness.post,
    })),
  },
}))

import { fetchAssistantChat } from '@/api/tpot'

describe('security operations assistant API', () => {
  it('posts a grounded read-only question to the assistant endpoint', async () => {
    axiosHarness.post.mockResolvedValue({
      data: {
        answer: 'Collector 正常运行。',
        intent: 'collector',
        generated_at: '2026-06-15T12:00:00+08:00',
        sources: [{ label: 'Collector', path: '/api/admin/collector/status' }],
        suggestions: [],
      },
    })

    const payload = {
      message: 'Collector 是否正常？',
      locale: 'zh' as const,
      history: [],
    }
    const result = await fetchAssistantChat(payload)

    expect(axiosHarness.post).toHaveBeenCalledWith('/admin/assistant/chat', payload)
    expect(result.intent).toBe('collector')
    expect(result.sources[0].path).toBe('/api/admin/collector/status')
  })
})
