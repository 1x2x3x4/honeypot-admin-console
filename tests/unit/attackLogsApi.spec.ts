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

import { fetchAdminAttackLogs, fetchProtocolTotals } from '@/api/tpot'

describe('Admin attack logs API', () => {
  it('uses the MySQL-backed admin attack logs endpoint', async () => {
    axiosHarness.get.mockResolvedValue({
      data: {
        items: [{ id: 42, src_ip: '198.51.100.8' }],
        total: 1,
        page: 1,
        page_size: 20,
        range: '24h',
      },
    })

    const result = await fetchAdminAttackLogs({
      page: 1,
      page_size: 20,
      range: '24h',
      sort: 'event_time_desc',
    })

    expect(axiosHarness.get).toHaveBeenCalledWith(
      '/admin/security/attack-logs',
      expect.objectContaining({
        params: expect.objectContaining({ range: '24h' }),
      }),
    )
    expect(result.items[0].id).toBe(42)
  })

  it('loads protocol totals from the all-history stats endpoint', async () => {
    axiosHarness.get.mockResolvedValue({
      data: {
        items: [
          {
            protocol: 'ssh',
            count: 12,
            source_ip_count: 4,
            last_attack_time: '2026-06-15 00:00:00',
          },
        ],
      },
    })

    const result = await fetchProtocolTotals('all')

    expect(axiosHarness.get).toHaveBeenCalledWith('/stats/protocols', {
      params: { range: 'all' },
    })
    expect(result[0]).toEqual(
      expect.objectContaining({
        protocol: 'ssh',
        count: 12,
        source_ip_count: 4,
      }),
    )
  })
})
