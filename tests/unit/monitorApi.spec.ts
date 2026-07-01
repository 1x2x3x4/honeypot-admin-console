import { describe, expect, it, vi } from 'vitest'

const axiosHarness = vi.hoisted(() => ({
  get: vi.fn(),
}))

vi.mock('axios', () => ({
  default: {
    create: vi.fn(() => ({
      get: axiosHarness.get,
    })),
  },
}))

describe('resource monitor API', () => {
  it('passes custom range and interval to monitor endpoints', async () => {
    vi.stubEnv('VITE_TPOT_MONITOR_API_ENABLED', 'true')
    vi.resetModules()
    axiosHarness.get.mockResolvedValue({
      data: {
        charts: [
          {
            id: 'server-usage',
            title: 'Server Usage',
            unit: '%',
            series: [{ key: 'cpu', name: 'CPU', unit: '%' }],
            data: [{ time: '12:00:00', cpu: 12 }],
          },
        ],
      },
    })

    const { fetchServerMonitorCharts } = await import('@/api/tpot')
    const result = await fetchServerMonitorCharts({
      range: 'custom',
      interval: '5m',
      startTime: '2026-06-28T10:00:00',
      endTime: '2026-06-28T12:00:00',
    })

    expect(axiosHarness.get).toHaveBeenCalledWith('/admin/monitor/server', {
      params: {
        range: 'custom',
        interval: '5m',
        start_time: '2026-06-28T10:00:00',
        end_time: '2026-06-28T12:00:00',
      },
    })
    expect(result[0].id).toBe('server-usage')
  })
})
