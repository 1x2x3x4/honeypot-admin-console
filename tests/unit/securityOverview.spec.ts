import { defineComponent, nextTick } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
import SecurityOverview from '@/views/security/overview/index.vue'
import zh from '@/locales/langs/zh.json'

const apiMock = vi.hoisted(() => ({
  fetchAdminAttackLogs: vi.fn().mockResolvedValue({
    items: [],
    total: 0,
    page: 1,
    page_size: 100,
    range: 'all',
  }),
  fetchLatestAttacks: vi.fn().mockResolvedValue([]),
  fetchProtocolTotals: vi.fn().mockResolvedValue([]),
  fetchSecuritySummary: vi.fn().mockResolvedValue({
    total_attacks: 0,
    last_minute: 0,
    last_hour: 0,
    last_24h: 0,
    unique_ips: 0,
    unique_countries: 0,
    top_protocol: '-',
    last_attack_time: '',
    latest_event_time: '',
    latest_data_age_seconds: null,
    has_recent_24h_data: false,
  }),
  fetchTopCountries: vi.fn().mockResolvedValue([]),
  fetchTopIps: vi.fn().mockResolvedValue([]),
}))

vi.mock('@/api/tpot', () => apiMock)

describe('security overview', () => {
  it('loads historical rankings and protocols with all range and latest logs with 24h range', async () => {
    const i18n = createI18n({
      legacy: false,
      locale: 'zh',
      messages: { zh },
    })
    const SlotStub = defineComponent({
      template: '<div><slot name="header" /><slot /></div>',
    })

    mount(SecurityOverview, {
      global: {
        plugins: [i18n, createPinia()],
        directives: { loading: () => {} },
        stubs: {
          ElRow: SlotStub,
          ElCol: SlotStub,
          ElCard: SlotStub,
          ElTable: SlotStub,
          ElTableColumn: true,
          ElTag: true,
          ArtBarChart: true,
          ArtLineChart: true,
          ArtRingChart: true,
        },
      },
    })

    await flushPromises()
    await nextTick()

    expect(apiMock.fetchTopIps).toHaveBeenCalledWith(10, 'all')
    expect(apiMock.fetchTopCountries).toHaveBeenCalledWith(10, 'all')
    expect(apiMock.fetchProtocolTotals).toHaveBeenCalledWith('all')
    expect(apiMock.fetchAdminAttackLogs).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        page_size: 1000,
        range: '24h',
        sort: 'event_time_desc',
      }),
    )
  })
})
