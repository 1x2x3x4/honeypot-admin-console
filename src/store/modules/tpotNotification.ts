import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { fetchNotificationStatusSnapshot } from '@/api/tpot'
import type {
  TpotNotificationItem,
  TpotNotificationSource,
  TpotNotificationType
} from '@/types/tpotNotification'

const POLL_INTERVAL_MS = 30_000
const RECONNECT_INTERVAL_MS = 10_000
const ATTACK_NOTIFICATION_THROTTLE_MS = 60_000
const MAX_NOTIFICATIONS = 50

interface AddNotificationInput {
  type: TpotNotificationType
  source: TpotNotificationSource
  title: string
  message: string
  params?: Record<string, string | number>
  dedupeKey: string
  actionRoute?: string
}

function createNotificationId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function getWebSocketUrl(): string {
  const configuredUrl = String(import.meta.env.VITE_WS_URL || '').trim()
  if (configuredUrl) return configuredUrl

  const apiBaseUrl = String(import.meta.env.VITE_API_BASE_URL || '').trim()
  if (apiBaseUrl) {
    const baseUrl = apiBaseUrl.replace(/\/api\/?$/, '').replace(/\/+$/, '')
    return `${baseUrl.replace(/^http:/, 'ws:').replace(/^https:/, 'wss:')}/ws/attacks`
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.host}/ws/attacks`
}

export const useTpotNotificationStore = defineStore(
  'tpotNotification',
  () => {
    const items = ref<TpotNotificationItem[]>([])
    const activeConditionKeys = ref<string[]>([])
    const lastAttackNotificationAt = ref(0)
    const attackSyncVersion = ref(0)
    const lastAttackBatchAt = ref('')
    const initialized = ref(false)

    let pollTimer: number | null = null
    let reconnectTimer: number | null = null
    let socket: WebSocket | null = null
    let consumers = 0
    let polling = false

    const unreadCount = computed(() => items.value.filter((item) => !item.read).length)

    function upsertNotification(input: AddNotificationInput, forceUnread = true) {
      const existing = items.value.find((item) => item.dedupeKey === input.dedupeKey)
      const createdAt = new Date().toISOString()

      if (existing) {
        existing.type = input.type
        existing.source = input.source
        existing.title = input.title
        existing.message = input.message
        existing.params = input.params
        existing.createdAt = createdAt
        existing.actionRoute = input.actionRoute
        if (forceUnread) existing.read = false
        items.value = [
          existing,
          ...items.value.filter((item) => item.id !== existing.id)
        ].slice(0, MAX_NOTIFICATIONS)
        return
      }

      items.value.unshift({
        id: createNotificationId(),
        createdAt,
        read: false,
        ...input
      })
      items.value = items.value.slice(0, MAX_NOTIFICATIONS)
    }

    function isConditionActive(key: string): boolean {
      return activeConditionKeys.value.includes(key)
    }

    function activateCondition(input: AddNotificationInput, activeNow: Set<string>) {
      activeNow.add(input.dedupeKey)
      if (!isConditionActive(input.dedupeKey)) upsertNotification(input)
    }

    function setActiveConditions(activeNow: Set<string>) {
      const realtimeKeys = activeConditionKeys.value.filter(
        (key) => key.startsWith('websocket:')
      )
      activeConditionKeys.value = [...new Set([...activeNow, ...realtimeKeys])]
    }

    function activateRealtimeCondition(input: AddNotificationInput) {
      if (!isConditionActive(input.dedupeKey)) {
        upsertNotification(input)
        activeConditionKeys.value = [...activeConditionKeys.value, input.dedupeKey]
      }
    }

    function deactivateRealtimeCondition(key: string) {
      activeConditionKeys.value = activeConditionKeys.value.filter((item) => item !== key)
    }

    function markRead(id: string) {
      const item = items.value.find((notification) => notification.id === id)
      if (item) item.read = true
    }

    function markAllRead() {
      items.value.forEach((item) => {
        item.read = true
      })
    }

    async function refreshStatus() {
      if (polling) return
      polling = true

      try {
        const snapshot = await fetchNotificationStatusSnapshot()
        if (!snapshot.enabled) return

        const activeNow = new Set<string>()
        const collector = snapshot.collector.data

        if (collector?.status === 'waiting_for_ssh') {
          activateCondition(
            {
              type: 'warning',
              source: 'collector',
              title: 'notification.collectorWaitingForSsh.title',
              message: 'notification.collectorWaitingForSsh.message',
              dedupeKey: 'collector:waiting_for_ssh',
              actionRoute: '/ops/collector-status'
            },
            activeNow
          )
        }

        if (collector?.status === 'waiting_for_redis') {
          activateCondition(
            {
              type: 'warning',
              source: 'collector',
              title: 'notification.collectorWaitingForRedis.title',
              message: 'notification.collectorWaitingForRedis.message',
              dedupeKey: 'collector:waiting_for_redis',
              actionRoute: '/ops/collector-status'
            },
            activeNow
          )
          activateCondition(
            {
              type: 'error',
              source: 'redis',
              title: 'notification.redisUnavailable.title',
              message: 'notification.redisUnavailable.message',
              dedupeKey: 'redis:unavailable',
              actionRoute: '/ops/collector-status'
            },
            activeNow
          )
        }

        if (collector?.status === 'duplicate_blocked') {
          activateCondition(
            {
              type: 'warning',
              source: 'collector',
              title: 'notification.collectorDuplicateBlocked.title',
              message: 'notification.collectorDuplicateBlocked.message',
              dedupeKey: 'collector:duplicate_blocked',
              actionRoute: '/ops/collector-status'
            },
            activeNow
          )
        }

        const redisNode = snapshot.resources.data?.nodes.find(
          (node) => node.type.toLowerCase() === 'redis' || node.name.toLowerCase().includes('redis')
        )
        if (
          redisNode &&
          ['offline', 'disconnected', 'error', 'warning'].includes(redisNode.status)
        ) {
          activateCondition(
            {
              type: 'error',
              source: 'redis',
              title: 'notification.redisUnavailable.title',
              message: 'notification.redisUnavailable.message',
              dedupeKey: 'redis:unavailable',
              actionRoute: '/ops/system-info'
            },
            activeNow
          )
        }

        if (
          !snapshot.mysql.available ||
          ['disconnected', 'unknown'].includes(snapshot.mysql.data?.status || 'unknown')
        ) {
          activateCondition(
            {
              type: 'error',
              source: 'mysql',
              title: 'notification.mysqlUnavailable.title',
              message: 'notification.mysqlUnavailable.message',
              dedupeKey: 'mysql:unavailable',
              actionRoute: '/ops/system-info'
            },
            activeNow
          )
        }

        setActiveConditions(activeNow)
      } finally {
        polling = false
        initialized.value = true
      }
    }

    function handleAttackBatch(count: number) {
      if (count > 0) {
        attackSyncVersion.value += 1
        lastAttackBatchAt.value = new Date().toISOString()
      }

      const now = Date.now()
      if (now - lastAttackNotificationAt.value < ATTACK_NOTIFICATION_THROTTLE_MS) return

      lastAttackNotificationAt.value = now
      upsertNotification({
        type: 'info',
        source: 'attack',
        title: 'notification.attackBatch.title',
        message: 'notification.attackBatch.message',
        params: { count },
        dedupeKey: 'attack:batch',
        actionRoute: '/security/attack-logs'
      })
    }

    function handleSocketMessage(event: MessageEvent<string>) {
      try {
        const payload = JSON.parse(event.data) as {
          type?: string
          transport?: string
          count?: number
          items?: unknown[]
        }

        if (payload.type === 'connected') {
          if (payload.transport === 'redis') {
            deactivateRealtimeCondition('redis:unavailable')
            activateRealtimeCondition({
              type: 'success',
              source: 'websocket',
              title: 'notification.websocketRedis.title',
              message: 'notification.websocketRedis.message',
              dedupeKey: 'websocket:redis',
              actionRoute: '/security/overview'
            })
          } else {
            deactivateRealtimeCondition('websocket:redis')
            activateRealtimeCondition({
              type: 'warning',
              source: 'redis',
              title: 'notification.redisUnavailable.title',
              message: 'notification.redisUnavailable.message',
              dedupeKey: 'redis:unavailable',
              actionRoute: '/ops/collector-status'
            })
          }
          return
        }

        if (payload.type === 'attack_batch') {
          const count = Number(payload.count ?? payload.items?.length ?? 0)
          if (count > 0) handleAttackBatch(count)
        }
      } catch {
        // Ignore malformed messages while keeping the status stream alive.
      }
    }

    function clearReconnectTimer() {
      if (reconnectTimer === null) return
      window.clearTimeout(reconnectTimer)
      reconnectTimer = null
    }

    function connectWebSocket() {
      if (
        socket?.readyState === WebSocket.OPEN ||
        socket?.readyState === WebSocket.CONNECTING
      ) {
        return
      }

      clearReconnectTimer()
      socket = new WebSocket(getWebSocketUrl())
      socket.onmessage = handleSocketMessage
      socket.onclose = () => {
        socket = null
        if (consumers > 0) {
          reconnectTimer = window.setTimeout(connectWebSocket, RECONNECT_INTERVAL_MS)
        }
      }
      socket.onerror = () => {
        socket?.close()
      }
    }

    function disconnectWebSocket() {
      clearReconnectTimer()
      if (!socket) return
      socket.onopen = null
      socket.onmessage = null
      socket.onerror = null
      socket.onclose = null
      socket.close()
      socket = null
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        refreshStatus()
        connectWebSocket()
      }
    }

    function start() {
      consumers += 1
      if (consumers > 1) return

      refreshStatus()
      connectWebSocket()
      pollTimer = window.setInterval(refreshStatus, POLL_INTERVAL_MS)
      document.addEventListener('visibilitychange', handleVisibilityChange)
    }

    function stop() {
      consumers = Math.max(0, consumers - 1)
      if (consumers > 0) return

      if (pollTimer !== null) {
        window.clearInterval(pollTimer)
        pollTimer = null
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      disconnectWebSocket()
    }

    return {
      items,
      activeConditionKeys,
      lastAttackNotificationAt,
      attackSyncVersion,
      lastAttackBatchAt,
      unreadCount,
      initialized,
      markRead,
      markAllRead,
      refreshStatus,
      start,
      stop
    }
  },
  {
    persist: {
      key: 'tpot-notification',
      storage: localStorage,
      pick: ['items', 'activeConditionKeys', 'lastAttackNotificationAt']
    }
  }
)
