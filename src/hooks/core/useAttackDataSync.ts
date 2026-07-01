import { onBeforeUnmount, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useTpotNotificationStore } from '@/store/modules/tpotNotification'

interface AttackDataSyncOptions {
  throttleMs?: number
}

const DEFAULT_THROTTLE_MS = 300_000

export function useAttackDataSync(
  refresh: () => Promise<void> | void,
  options: AttackDataSyncOptions = {}
) {
  const notificationStore = useTpotNotificationStore()
  const { attackSyncVersion } = storeToRefs(notificationStore)
  const throttleMs = options.throttleMs ?? DEFAULT_THROTTLE_MS

  let refreshTimer: number | null = null
  let lastRefreshAt = 0
  let pendingWhileHidden = false
  let pendingAfterRun = false
  let running = false

  function clearRefreshTimer() {
    if (refreshTimer === null) return
    window.clearTimeout(refreshTimer)
    refreshTimer = null
  }

  async function runRefresh() {
    refreshTimer = null
    if (running) {
      pendingAfterRun = true
      return
    }

    running = true
    lastRefreshAt = Date.now()
    pendingWhileHidden = false
    try {
      await refresh()
    } finally {
      running = false
      if (pendingAfterRun && document.visibilityState === 'visible') {
        pendingAfterRun = false
        requestRefresh()
      }
    }
  }

  function requestRefresh(force = false) {
    if (document.visibilityState !== 'visible') {
      pendingWhileHidden = true
      return
    }

    if (refreshTimer !== null) return
    const elapsed = Date.now() - lastRefreshAt
    const delay = force ? 0 : Math.max(0, throttleMs - elapsed)
    refreshTimer = window.setTimeout(() => void runRefresh(), delay)
  }

  function handleVisibilityChange() {
    if (document.visibilityState === 'visible' && pendingWhileHidden) {
      requestRefresh(true)
    }
  }

  const stopWatch = watch(
    attackSyncVersion,
    (version, previousVersion) => {
      if (version !== previousVersion) requestRefresh()
    },
    { flush: 'post' }
  )

  document.addEventListener('visibilitychange', handleVisibilityChange)

  onBeforeUnmount(() => {
    stopWatch()
    clearRefreshTimer()
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  })

  return {
    requestAttackDataSync: requestRefresh
  }
}
