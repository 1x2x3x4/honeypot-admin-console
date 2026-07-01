import { describe, expect, it, vi } from 'vitest'

const axiosHarness = vi.hoisted(() => ({
  get: vi.fn(),
  isAxiosError: vi.fn((error: unknown) => {
    return Boolean(error && typeof error === 'object' && 'isAxiosError' in error)
  }),
}))

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => ({
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() },
      },
      get: axiosHarness.get,
    })),
    isAxiosError: axiosHarness.isAxiosError,
  },
}))

describe('tpot api unauthorized handling', () => {
  it('does not convert 401 responses into empty data', async () => {
    const unauthorizedError = {
      isAxiosError: true,
      response: { status: 401 },
    }
    axiosHarness.get.mockRejectedValue(unauthorizedError)

    vi.resetModules()
    const { fetchSecuritySummary } = await import('@/api/tpot')

    await expect(fetchSecuritySummary()).rejects.toBe(unauthorizedError)
  })
})
