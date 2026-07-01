import type { CollectorStatus, MysqlStatus, ResourceOverview } from '@/types/tpot'

export type TpotNotificationType = 'info' | 'success' | 'warning' | 'error'

export type TpotNotificationSource =
  | 'collector'
  | 'redis'
  | 'mysql'
  | 'websocket'
  | 'attack'
  | 'system'

export interface TpotNotificationItem {
  id: string
  type: TpotNotificationType
  source: TpotNotificationSource
  title: string
  message: string
  params?: Record<string, string | number>
  createdAt: string
  read: boolean
  dedupeKey: string
  actionRoute?: string
}

export interface TpotNotificationStatusResult<T> {
  available: boolean
  data: T | null
}

export interface TpotNotificationStatusSnapshot {
  enabled: boolean
  collector: TpotNotificationStatusResult<CollectorStatus>
  resources: TpotNotificationStatusResult<ResourceOverview>
  mysql: TpotNotificationStatusResult<MysqlStatus>
}
