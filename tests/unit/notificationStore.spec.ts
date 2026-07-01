import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { createPersistedState } from 'pinia-plugin-persistedstate'
import { useTpotNotificationStore } from '@/store/modules/tpotNotification'

const apiMock = vi.hoisted(() => ({
  fetchNotificationStatusSnapshot: vi.fn(),
}))

vi.mock('@/api/tpot', () => apiMock)

function createTestPinia() {
  const pinia = createPinia()
  pinia.use(createPersistedState())
  createApp({ render: () => null }).use(pinia)
  setActivePinia(pinia)
  return pinia
}

describe('security operations notification store', () => {
  beforeEach(() => {
    localStorage.clear()
    apiMock.fetchNotificationStatusSnapshot.mockReset()
    apiMock.fetchNotificationStatusSnapshot.mockResolvedValue({
      enabled: true,
      collector: {
        available: true,
        data: { status: 'waiting_for_ssh' },
      },
      resources: { available: true, data: { nodes: [] } },
      mysql: {
        available: true,
        data: { status: 'connected' },
      },
    })
    createTestPinia()
  })

  it('creates one deduplicated waiting_for_ssh notification', async () => {
    const store = useTpotNotificationStore()

    await store.refreshStatus()
    await store.refreshStatus()

    expect(store.items).toHaveLength(1)
    expect(store.items[0].dedupeKey).toBe('collector:waiting_for_ssh')
    expect(store.items[0].title).toBe('notification.collectorWaitingForSsh.title')
    expect(store.unreadCount).toBe(1)
  })

  it('marks all notifications as read', async () => {
    const store = useTpotNotificationStore()
    await store.refreshStatus()

    store.markAllRead()

    expect(store.unreadCount).toBe(0)
    expect(store.items.every((item) => item.read)).toBe(true)
  })

  it('persists read state through localStorage rehydration', async () => {
    const firstStore = useTpotNotificationStore()
    await firstStore.refreshStatus()
    firstStore.markAllRead()
    await Promise.resolve()

    expect(localStorage.getItem('tpot-notification')).toContain('"read":true')

    createTestPinia()
    const restoredStore = useTpotNotificationStore()

    expect(restoredStore.items).toHaveLength(1)
    expect(restoredStore.items[0].read).toBe(true)
    expect(restoredStore.unreadCount).toBe(0)
  })
})
