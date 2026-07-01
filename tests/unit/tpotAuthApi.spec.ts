import { beforeEach, describe, expect, it, vi } from 'vitest'
import { StorageConfig } from '@/utils/storage/storage-config'

const axiosHarness = vi.hoisted(() => ({
  requestInterceptor: undefined as
    | ((request: Record<string, unknown>) => Record<string, unknown> | Promise<Record<string, unknown>>)
    | undefined,
  capturedConfig: null as Record<string, unknown> | null,
}))

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => ({
      interceptors: {
        request: {
          use: vi.fn((handler) => {
            axiosHarness.requestInterceptor = handler
          }),
        },
      },
      get: vi.fn(async (_url: string, config?: Record<string, unknown>) => {
        let request = {
          ...(config ?? {}),
          headers: { ...((config?.headers as Record<string, unknown> | undefined) ?? {}) },
        }
        if (axiosHarness.requestInterceptor) {
          request = await axiosHarness.requestInterceptor(request)
        }
        axiosHarness.capturedConfig = request
        return {
          data: {
            items: [],
          },
        }
      }),
    })),
    isAxiosError: vi.fn(() => false),
  },
}))

import { fetchProtocolTotals } from '@/api/tpot'

describe('tpot api auth headers', () => {
  beforeEach(() => {
    axiosHarness.capturedConfig = null
    localStorage.clear()
  })

  it('attaches the bearer token to tpot api requests', async () => {
    localStorage.setItem(
      StorageConfig.generateStorageKey('user'),
      JSON.stringify({ accessToken: 'signed-token' }),
    )

    await fetchProtocolTotals('all')

    expect(axiosHarness.capturedConfig).not.toBeNull()
    expect(
      (axiosHarness.capturedConfig?.headers as Record<string, string> | undefined)?.Authorization,
    ).toBe('Bearer signed-token')
  })
})
