import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useUserStore } from '@/store/modules/user'

describe('auth session state', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('derives login state from access token and user info', () => {
    const userStore = useUserStore()

    expect(userStore.isLogin).toBe(false)

    userStore.setToken('signed-token')
    expect(userStore.isLogin).toBe(false)

    userStore.setUserInfo({
      buttons: [],
      roles: ['R_USER'],
      userId: 1,
      userName: 'tester',
      email: 'tester@example.com',
    })

    expect(userStore.isLogin).toBe(true)
  })

  it('uses backend button permissions for fine-grained auth checks', async () => {
    const userStore = useUserStore()
    userStore.setUserInfo({
      buttons: ['system:user:list'],
      roles: ['R_ADMIN'],
      userId: 2,
      userName: 'ops',
      email: 'ops@example.com',
    })

    const { useAuth } = await import('@/hooks/core/useAuth')
    const { hasAuth } = useAuth()

    expect(hasAuth('system:user:list')).toBe(true)
    expect(hasAuth('system:user:delete')).toBe(false)
  })
})
