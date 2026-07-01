import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import ArtNotification from '@/components/core/layouts/art-notification/index.vue'
import { useTpotNotificationStore } from '@/store/modules/tpotNotification'
import zh from '@/locales/langs/zh.json'
import en from '@/locales/langs/en.json'

vi.mock('@/api/tpot', () => ({
  fetchNotificationStatusSnapshot: vi.fn(),
}))

describe('notification popover', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders real store items and marks all as read', async () => {
    vi.useFakeTimers()
    const pinia = createPinia()
    setActivePinia(pinia)
    const store = useTpotNotificationStore()
    store.items.push({
      id: 'notice-1',
      type: 'warning',
      source: 'collector',
      title: 'notification.collectorWaitingForSsh.title',
      message: 'notification.collectorWaitingForSsh.message',
      createdAt: '2026-06-15T00:00:00Z',
      read: false,
      dedupeKey: 'collector:waiting_for_ssh',
    })
    const i18n = createI18n({
      legacy: false,
      locale: 'zh',
      messages: { zh, en },
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { template: '<div />' } }],
    })

    const wrapper = mount(ArtNotification, {
      props: { value: true },
      global: {
        plugins: [pinia, i18n, router],
        stubs: {
          ArtSvgIcon: { template: '<i class="art-svg-icon" />' },
        },
      },
    })
    await vi.advanceTimersByTimeAsync(0)

    expect(wrapper.text()).toContain('采集器等待 SSH 隧道')
    expect(wrapper.text()).toContain('1 条未读')

    await wrapper.get('.mark-all-button').trigger('click')
    expect(store.unreadCount).toBe(0)
  })
})
