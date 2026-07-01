import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { showNotificationTitleToast } from '@/utils/tpotNotificationToast'
import type { TpotNotificationItem } from '@/types/tpotNotification'

const notificationMock = vi.hoisted(() => vi.fn())

vi.mock('element-plus', () => ({
  ElNotification: notificationMock
}))

const notificationItem: TpotNotificationItem = {
  id: 'notice-1',
  type: 'warning',
  source: 'collector',
  title: 'notification.collectorWaitingForSsh.title',
  message: 'notification.collectorWaitingForSsh.message',
  createdAt: '2026-06-15T00:00:00Z',
  read: false,
  dedupeKey: 'collector:waiting_for_ssh'
}

describe('notification title toast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    notificationMock.mockClear()
    document.head.innerHTML = ''
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows only the localized notification title on the right', () => {
    showNotificationTitleToast(notificationItem, (key) => `localized:${key}`)

    expect(notificationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'localized:notification.collectorWaitingForSsh.title',
        message: '',
        type: 'warning',
        position: 'top-right',
        duration: 0,
        showClose: false
      })
    )
  })

  it('closes when clicked and after five seconds', () => {
    const close = vi.fn()
    notificationMock.mockReturnValue({ close })

    showNotificationTitleToast(notificationItem, (key) => key)

    const options = notificationMock.mock.calls[0][0]
    options.onClick()
    expect(close).toHaveBeenCalledTimes(1)

    close.mockClear()
    showNotificationTitleToast(notificationItem, (key) => key)
    vi.advanceTimersByTime(4999)
    expect(close).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(close).toHaveBeenCalledTimes(1)
  })

  it('injects slide-in and final fade-out animation', () => {
    showNotificationTitleToast(notificationItem, (key) => key)

    const style = document.getElementById('tpot-notification-title-toast-style')
    expect(style?.textContent).toContain('tpot-notification-title-toast-in')
    expect(style?.textContent).toContain('tpot-notification-title-toast-out 1.5s ease 3.5s')
  })
})
