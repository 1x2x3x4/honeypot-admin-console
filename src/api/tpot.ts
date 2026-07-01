import axios, { type InternalAxiosRequestConfig } from 'axios'
import { toAuthorizationHeader } from '@/utils/authToken'
import { StorageConfig } from '@/utils/storage/storage-config'
import type {
  AdminAttackLogPageResponse,
  AdminAttackLogQuery,
  AssistantChatRequest,
  AssistantChatResponse,
  CollectorRecentRecord,
  CollectorStatus,
  MysqlStatus,
  MysqlWriteTrendItem,
  OperationTrend,
  ProtocolStatsItem,
  ResourceEdge,
  ResourceOverview,
  SecuritySummary,
  ServerMetricItem,
  ServerStatus,
  ServicePortStatus,
  SystemInfo,
  TpotAttackEvent,
  TpotMetricChart,
  TpotMonitorQuery,
  TpotStatsRange,
  TopCountryItem,
  TopIpItem
} from '@/types/tpot'
import type {
  TpotNotificationStatusResult,
  TpotNotificationStatusSnapshot
} from '@/types/tpotNotification'

function getApiRoot() {
  const rawBaseUrl = String(import.meta.env.VITE_API_BASE_URL || '').trim()
  if (!rawBaseUrl) return '/api'

  const baseUrl = rawBaseUrl.replace(/\/+$/, '')
  return baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`
}

const tpotClient = axios.create({
  baseURL: getApiRoot(),
  timeout: 8000,
  withCredentials: import.meta.env.VITE_WITH_CREDENTIALS === 'true'
})

function getAccessToken(): string {
  try {
    const currentKey = StorageConfig.generateStorageKey('user')
    const fallbackKey =
      Object.keys(localStorage).find((key) => StorageConfig.createKeyPattern('user').test(key)) || 'user'
    const raw = localStorage.getItem(currentKey) || localStorage.getItem(fallbackKey)
    if (!raw) return ''

    const parsed = JSON.parse(raw) as { accessToken?: unknown }
    return typeof parsed.accessToken === 'string' ? parsed.accessToken : ''
  } catch {
    return ''
  }
}

tpotClient.interceptors?.request?.use?.((request: InternalAxiosRequestConfig) => {
  const accessToken = getAccessToken()
  if (!accessToken) return request

  const authorization = toAuthorizationHeader(accessToken)
  if (typeof request.headers?.set === 'function') {
    request.headers.set('Authorization', authorization)
  } else {
    request.headers = {
      ...(request.headers ?? {}),
      Authorization: authorization
    } as typeof request.headers
  }

  return request
})

function clearStoredUserSession() {
  try {
    const currentKey = StorageConfig.generateStorageKey('user')
    localStorage.removeItem(currentKey)
    Object.keys(localStorage)
      .filter((key) => StorageConfig.createKeyPattern('user').test(key))
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    // Ignore storage failures; the rejected request still prevents stale data.
  }
}

function redirectToLogin() {
  if (typeof window === 'undefined') return
  const currentPath = window.location.hash.replace(/^#/, '') || '/security/overview'
  const redirect = currentPath.startsWith('/auth/login') ? '' : `?redirect=${encodeURIComponent(currentPath)}`
  window.location.hash = `/auth/login${redirect}`
}

function isUnauthorizedError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401
}

tpotClient.interceptors?.response?.use?.(
  (response) => response,
  (error) => {
    if (isUnauthorizedError(error)) {
      clearStoredUserSession()
      redirectToLogin()
    }
    return Promise.reject(error)
  }
)

const opsApiEnabled = import.meta.env.VITE_TPOT_OPS_API_ENABLED === 'true'
const monitorApiEnabled = import.meta.env.VITE_TPOT_MONITOR_API_ENABLED === 'true'
const unavailableLogKeys = new Set<string>()
const opsConfigLogKeys = new Set<string>()
const monitorConfigLogKeys = new Set<string>()
const inFlightRequests = new Map<string, Promise<unknown>>()

function logApiUnavailable(key: string) {
  if (unavailableLogKeys.has(key)) return
  unavailableLogKeys.add(key)
  console.info(`[蜜罐安全运营平台] ${key} 接口不可用，页面将显示空状态。`)
}

function logOpsApiNotConfigured(key: string) {
  if (opsConfigLogKeys.has(key)) return
  opsConfigLogKeys.add(key)
  console.info(`[蜜罐安全运营平台] 运维接口未启用，${key} 页面显示未配置状态。`)
}

function logMonitorApiNotConfigured(key: string) {
  if (monitorConfigLogKeys.has(key)) return
  monitorConfigLogKeys.add(key)
  console.info(`[蜜罐安全运营平台] ${key} 资源监控接口暂未配置，页面将显示空状态。`)
}

function unwrapData<T>(payload: unknown): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: T }).data
  }
  return payload as T
}

function unwrapItems(payload: unknown): any[] {
  const data = unwrapData<any>(payload)
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.records)) return data.records
  if (Array.isArray(data?.attacks)) return data.attacks
  return []
}

function toNumber(value: unknown, defaultValue = 0): number {
  const number = Number(value)
  return Number.isFinite(number) ? number : defaultValue
}

function toStringValue(value: unknown, defaultValue = ''): string {
  if (value === undefined || value === null) return defaultValue
  return String(value)
}

const EMPTY_SECURITY_SUMMARY: SecuritySummary = {
  total_attacks: 0,
  last_minute: 0,
  last_hour: 0,
  last_24h: 0,
  unique_ips: 0,
  unique_countries: 0,
  top_protocol: '',
  last_attack_time: '',
  latest_event_time: '',
  latest_data_age_seconds: null,
  has_recent_24h_data: false
}

const EMPTY_OPERATION_TREND: OperationTrend = {
  labels: [],
  values: []
}

const EMPTY_COLLECTOR_STATUS: CollectorStatus = {
  status: 'unknown',
  collector_path: '',
  script_path: '',
  enabled: false,
  autostart: false,
  running: false,
  transport: '',
  es_url: '',
  redis_stream: '',
  startup_time_utc: '',
    rows_written: 0,
    latest_mysql_write_time: '',
    last_error: '',
    pending_publish_queue: 0,
    database: 'tpot_db',
  table: 'tpot_attack_data',
  latest_mysql_time: '',
  latest_event_time: '',
  latest_created_at: '',
  latest_es_index: '',
  latest_es_doc_id: '',
  inserted_5m: 0,
  inserted_1h: 0,
  inserted_24h: 0,
  total_rows: 0,
  delay_seconds: 0,
  ingest_delay_seconds: 0,
  note: '后端接口未配置或暂不可用。'
}

const EMPTY_SYSTEM_INFO: SystemInfo = {
  service_name: '?????? FastAPI',
  environment: '',
  api_status: 'unknown',
  api_base_url: String(import.meta.env.VITE_API_BASE_URL || ''),
  api_host: '',
  api_port: null,
  database_name: 'tpot_db',
  python_version: '',
  fastapi_version: '',
  backend_version: '',
  admin_version: '',
  started_at: ''
}

const EMPTY_MYSQL_STATUS: MysqlStatus = {
  status: 'unknown',
  database: 'tpot_db',
  table: 'tpot_attack_data',
  total_rows: 0,
  latest_event_time: '',
  latest_created_at: '',
  last_5m_rows: 0,
  last_1h_rows: 0,
  last_24h_rows: 0,
  table_status: []
}

const EMPTY_SERVER_STATUS: ServerStatus = {
  status: 'unknown',
  provider: '',
  region: '',
  public_ip: '',
  ssh_port: null,
  tpot_web_port: null,
  elasticsearch_tunnel_port: null,
  fastapi_port: null,
  admin_port: null,
  attack_map_port: null,
  cpu_usage: null,
  memory_usage: null,
  disk_usage: null,
  load_average: null,
  uptime: null,
  note: '后端接口未配置或暂不可用。'
}

const EMPTY_RESOURCE_OVERVIEW: ResourceOverview = {
  nodes: [],
  edges: [],
  updated_at: ''
}

function cloneSecuritySummary(): SecuritySummary {
  return { ...EMPTY_SECURITY_SUMMARY }
}

function cloneCollectorStatus(): CollectorStatus {
  return { ...EMPTY_COLLECTOR_STATUS }
}

function cloneSystemInfo(): SystemInfo {
  return { ...EMPTY_SYSTEM_INFO }
}

function cloneMysqlStatus(): MysqlStatus {
  return { ...EMPTY_MYSQL_STATUS, table_status: [] }
}

function cloneServerStatus(): ServerStatus {
  return { ...EMPTY_SERVER_STATUS }
}

function cloneResourceOverview(): ResourceOverview {
  return { ...EMPTY_RESOURCE_OVERVIEW, nodes: [], edges: [] }
}

function normalizeAttackList(payload: unknown): TpotAttackEvent[] {
  return unwrapItems(payload) as TpotAttackEvent[]
}

function normalizeAdminAttackLogPage(payload: unknown): AdminAttackLogPageResponse {
  const data = unwrapData<any>(payload) ?? {}
  return {
    items: Array.isArray(data.items) ? data.items : [],
    total: toNumber(data.total),
    page: toNumber(data.page, 1),
    page_size: toNumber(data.page_size, 20),
    range: data.range || '24h'
  }
}

function normalizeSecuritySummary(payload: unknown): SecuritySummary {
  const data = unwrapData<any>(payload) ?? {}

  return {
    total_attacks: toNumber(data.total_attacks ?? data.total),
    last_minute: toNumber(data.last_minute ?? data.last_1m),
    last_hour: toNumber(data.last_hour ?? data.last_1h),
    last_24h: toNumber(data.last_24h ?? data.last_24_hours),
    unique_ips: toNumber(data.unique_ips ?? data.unique_source_ips),
    unique_countries: toNumber(data.unique_countries),
    top_protocol: toStringValue(data.top_protocol),
    last_attack_time: toStringValue(data.last_attack_time ?? data.last_seen),
    latest_event_time: toStringValue(data.latest_event_time ?? data.last_attack_time ?? data.last_seen),
    latest_data_age_seconds:
      data.latest_data_age_seconds === undefined || data.latest_data_age_seconds === null
        ? null
        : toNumber(data.latest_data_age_seconds),
    has_recent_24h_data: Boolean(data.has_recent_24h_data ?? toNumber(data.last_24h) > 0)
  }
}

function filterAttacksByRange(attacks: TpotAttackEvent[], range: TpotStatsRange): TpotAttackEvent[] {
  if (range === 'all') return attacks

  const ranges: Record<Exclude<TpotStatsRange, 'all'>, number> = {
    '1m': 60_000,
    '1h': 3_600_000,
    '24h': 86_400_000
  }
  const now = Date.now()
  return attacks.filter((attack) => now - Date.parse(attack.event_time) <= ranges[range])
}

function normalizeTopIpItems(payload: unknown, limit = 10): TopIpItem[] {
  return unwrapItems(payload)
    .slice(0, limit)
    .map((item: any) => ({
      src_ip: toStringValue(item.src_ip ?? item.ip, '-'),
      count: toNumber(item.count ?? item.hits),
      country: toStringValue(item.country ?? item.src_country, '-'),
      city: toStringValue(item.city ?? item.src_city, '-'),
      asn: toStringValue(item.asn ?? item.src_asn, '-'),
      as_org: toStringValue(item.as_org ?? item.asOrg ?? item.src_as_org, '-'),
      protocols: Array.isArray(item.protocols)
        ? item.protocols.map(String)
        : item.protocol || item.last_protocol
          ? [String(item.protocol || item.last_protocol)]
          : [],
      ports: Array.isArray(item.ports)
        ? item.ports.map(Number)
        : item.dest_port || item.port
          ? [Number(item.dest_port || item.port)]
          : [],
      credentials: Array.isArray(item.credentials) ? item.credentials.map(String) : [],
      first_seen: toStringValue(item.first_seen ?? item.firstSeen ?? item.last_seen),
      last_seen: toStringValue(item.last_seen ?? item.lastSeen ?? item.last_attack_time)
    }))
}

function normalizeTopCountryItems(payload: unknown, limit = 10): TopCountryItem[] {
  return unwrapItems(payload)
    .slice(0, limit)
    .map((item: any) => ({
      country: toStringValue(item.country ?? item.src_country, '-'),
      country_code: toStringValue(item.country_code ?? item.countryCode ?? item.src_country_code, '-'),
      count: toNumber(item.count ?? item.hits),
      top_protocol: toStringValue(item.top_protocol ?? item.topProtocol ?? item.protocol, '-'),
      last_attack_time: toStringValue(item.last_attack_time ?? item.last_seen ?? item.lastSeen)
    }))
}

function normalizeProtocolTotals(payload: unknown): ProtocolStatsItem[] {
  return unwrapItems(payload).map((item: any) => ({
    protocol: toStringValue(item.protocol, 'unknown'),
    count: toNumber(item.count),
    ports: [],
    honeypots: [],
    source_ip_count: toNumber(item.source_ip_count),
    last_attack_time: toStringValue(item.last_attack_time),
    trend: Array.from({ length: 24 }, () => 0)
  }))
}

function normalizeCollectorStatus(payload: unknown): CollectorStatus {
  const data = unwrapData<Partial<CollectorStatus> & Record<string, any>>(payload) ?? {}
  return {
    ...cloneCollectorStatus(),
    ...data,
    collector_path: toStringValue(data.collector_path ?? data.script_path),
    script_path: toStringValue(data.script_path ?? data.collector_path),
    latest_mysql_time: toStringValue(data.latest_mysql_time ?? data.latest_created_at ?? data.latest_event_time),
    latest_event_time: toStringValue(data.latest_event_time),
    latest_created_at: toStringValue(data.latest_created_at ?? data.latest_mysql_time),
    transport: toStringValue(data.transport),
    es_url: toStringValue(data.es_url),
    redis_stream: toStringValue(data.redis_stream),
    startup_time_utc: toStringValue(data.startup_time_utc),
    latest_mysql_write_time: toStringValue(data.latest_mysql_write_time),
    last_error: toStringValue(data.last_error),
    pending_publish_queue: toNumber(data.pending_publish_queue),
    enabled: Boolean(data.enabled),
    autostart: Boolean(data.autostart),
    running: Boolean(data.running),
    rows_written: toNumber(data.rows_written),
    delay_seconds: toNumber(data.delay_seconds ?? data.ingest_delay_seconds),
    ingest_delay_seconds: toNumber(data.ingest_delay_seconds ?? data.delay_seconds),
    inserted_5m: toNumber(data.inserted_5m),
    inserted_1h: toNumber(data.inserted_1h),
    inserted_24h: toNumber(data.inserted_24h),
    total_rows: toNumber(data.total_rows)
  }
}

function normalizeCollectorRecentRecords(payload: unknown): CollectorRecentRecord[] {
  return unwrapItems(payload).map((item: any) => ({
    id: toStringValue(item.id ?? item.es_doc_id ?? item.esDocId, '-'),
    event_time: toStringValue(item.event_time ?? item.eventTime ?? item.time),
    created_at: toStringValue(item.created_at ?? item.createdAt ?? item.event_time ?? item.eventTime),
    src_ip: toStringValue(item.src_ip ?? item.srcIp, '-'),
    protocol: toStringValue(item.protocol, '-'),
    dest_port: toNumber(item.dest_port ?? item.destPort),
    honeypot_type: toStringValue(item.honeypot_type ?? item.honeypotType, '-'),
    es_index: toStringValue(item.es_index ?? item.esIndex, '-'),
    es_doc_id: toStringValue(item.es_doc_id ?? item.esDocId, '-'),
    status: item.status
  }))
}

function normalizeOperationTrend(payload: unknown): OperationTrend {
  const data = unwrapData<any>(payload)
  if (Array.isArray(data?.labels) && Array.isArray(data?.values)) {
    return {
      labels: data.labels.map(String),
      values: data.values.map(Number)
    }
  }

  const items = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : []
  if (!items.length) return { ...EMPTY_OPERATION_TREND, labels: [], values: [] }

  return {
    labels: items.map((item: any) => toStringValue(item.time ?? item.label ?? item.timestamp, '-')),
    values: items.map((item: any) => toNumber(item.value ?? item.delay ?? item.rows ?? item.count))
  }
}

function normalizeSystemInfo(payload: unknown): SystemInfo {
  const data = unwrapData<Partial<SystemInfo> & Record<string, any>>(payload) ?? {}
  return {
    ...cloneSystemInfo(),
    ...data,
    service_name: toStringValue(data.service_name ?? data.service, EMPTY_SYSTEM_INFO.service_name),
    environment: toStringValue(data.environment ?? data.env),
    api_status: toStringValue(data.api_status, 'unknown'),
    api_base_url: toStringValue(data.api_base_url ?? import.meta.env.VITE_API_BASE_URL),
    api_host: toStringValue(data.api_host),
    api_port: data.api_port === undefined || data.api_port === null ? null : toNumber(data.api_port),
    database_name: toStringValue(data.database_name ?? data.database, EMPTY_SYSTEM_INFO.database_name),
    backend_version: toStringValue(data.backend_version)
  }
}

function normalizeMysqlStatus(payload: unknown): MysqlStatus {
  const data = unwrapData<Partial<MysqlStatus> & Record<string, any>>(payload) ?? {}
  return {
    ...cloneMysqlStatus(),
    ...data,
    latest_event_time: toStringValue(data.latest_event_time),
    latest_created_at: toStringValue(data.latest_created_at),
    last_5m_rows: toNumber(data.last_5m_rows),
    last_1h_rows: toNumber(data.last_1h_rows),
    last_24h_rows: toNumber(data.last_24h_rows),
    total_rows: toNumber(data.total_rows),
    table_status: Array.isArray(data.table_status) ? data.table_status : []
  }
}

function normalizeMysqlWriteTrend(payload: unknown): MysqlWriteTrendItem[] {
  return unwrapItems(payload).map((item: any) => ({
    time: toStringValue(item.time ?? item.timestamp ?? item.label, '-'),
    rows: toNumber(item.rows ?? item.value ?? item.count)
  }))
}

function normalizeServerStatus(payload: unknown): ServerStatus {
  const data = unwrapData<Partial<ServerStatus> & Record<string, any>>(payload) ?? {}
  return {
    ...cloneServerStatus(),
    ...data,
    public_ip: toStringValue(data.public_ip ?? data.publicIp),
    ssh_port: data.ssh_port ?? data.sshPort ?? null,
    tpot_web_port: data.tpot_web_port ?? data.tpotWebPort ?? null,
    elasticsearch_tunnel_port: data.elasticsearch_tunnel_port ?? data.elasticsearchTunnelPort ?? null,
    fastapi_port: data.fastapi_port ?? data.fastapiPort ?? null,
    admin_port: data.admin_port ?? data.adminPort ?? null,
    attack_map_port: data.attack_map_port ?? data.attackMapPort ?? null,
    cpu_usage: data.cpu_usage ?? data.cpuUsage ?? null,
    memory_usage: data.memory_usage ?? data.memoryUsage ?? null,
    disk_usage: data.disk_usage ?? data.diskUsage ?? null,
    load_average: data.load_average ?? data.loadAverage ?? null
  }
}

function normalizeServerMetrics(payload: unknown): ServerMetricItem[] {
  return unwrapItems(payload).map((item: any) => ({
    time: toStringValue(item.time ?? item.timestamp ?? item.label, '-'),
    cpu: toNumber(item.cpu ?? item.cpu_usage ?? item.cpuUsage),
    memory: toNumber(item.memory ?? item.memory_usage ?? item.memoryUsage),
    disk: toNumber(item.disk ?? item.disk_usage ?? item.diskUsage),
    disk_read: item.disk_read === undefined && item.diskRead === undefined ? undefined : toNumber(item.disk_read ?? item.diskRead),
    disk_write: item.disk_write === undefined && item.diskWrite === undefined ? undefined : toNumber(item.disk_write ?? item.diskWrite),
    network_in: item.network_in === undefined && item.networkIn === undefined ? undefined : toNumber(item.network_in ?? item.networkIn),
    network_out: item.network_out === undefined && item.networkOut === undefined ? undefined : toNumber(item.network_out ?? item.networkOut)
  }))
}

function normalizeServicePortStatus(payload: unknown): ServicePortStatus[] {
  return unwrapItems(payload).map((item: any) => ({
    name: toStringValue(item.name ?? item.service, '-'),
    host: toStringValue(item.host ?? item.ip, '127.0.0.1'),
    port: toNumber(item.port),
    status: item.status || 'unknown',
    description: item.description,
    expected_status: item.expected_status ?? item.expectedStatus,
    listening:
      item.listening === undefined && item.is_listening === undefined && item.isListening === undefined
        ? undefined
        : Boolean(item.listening ?? item.is_listening ?? item.isListening),
    process_name: toStringValue(item.process_name ?? item.processName ?? item.process),
    pid: item.pid === undefined || item.pid === null ? null : toNumber(item.pid),
    checked_at: toStringValue(item.checked_at ?? item.checkedAt ?? item.probed_at ?? item.probedAt),
    updated_at: toStringValue(item.updated_at ?? item.updatedAt)
  }))
}

function normalizeResourceOverview(payload: unknown): ResourceOverview {
  const data = unwrapData<Partial<ResourceOverview> & Record<string, any>>(payload) ?? {}
  const rawEdges = Array.isArray(data.edges) ? data.edges : []
  const edges: ResourceEdge[] = rawEdges
    .map((edge: ResourceEdge | [string, string]) => {
      if (Array.isArray(edge)) return { source: edge[0], target: edge[1] }
      return edge
    })
    .filter((edge) => edge?.source && edge?.target)

  return {
    nodes: Array.isArray(data.nodes) ? data.nodes : [],
    edges,
    updated_at: toStringValue(data.updated_at),
    status: data.status
  }
}

async function getNotificationStatusResult<T>(
  url: string,
  normalize: (payload: unknown) => T
): Promise<TpotNotificationStatusResult<T>> {
  try {
    const response = await tpotClient.get(url)
    return {
      available: true,
      data: normalize(response.data)
    }
  } catch {
    return {
      available: false,
      data: null
    }
  }
}

function normalizeMetricCharts(payload: unknown): TpotMetricChart[] {
  const data = unwrapData<any>(payload)
  const charts = Array.isArray(data) ? data : Array.isArray(data?.charts) ? data.charts : []

  return charts
    .map((chart: any) => ({
      id: toStringValue(chart.id ?? chart.key ?? chart.title, '-'),
      title: toStringValue(chart.title, '-'),
      unit: toStringValue(chart.unit),
      series: Array.isArray(chart.series)
        ? chart.series.map((item: any) => ({
            key: toStringValue(item.key ?? item.name, '-'),
            name: toStringValue(item.name ?? item.key, '-'),
            unit: toStringValue(item.unit ?? chart.unit),
            color: item.color ? String(item.color) : undefined
          }))
        : [],
      data: unwrapItems(chart).map((item: any) => ({
        ...item,
        time: toStringValue(item.time ?? item.timestamp ?? item.label, '-')
      }))
    }))
    .filter((chart: TpotMetricChart) => chart.series.length && chart.data.length)
}

function calculateProtocolStats(attacks: TpotAttackEvent[]): ProtocolStatsItem[] {
  const now = Date.now()
  const groups = new Map<string, {
    count: number
    ports: Set<number>
    honeypots: Set<string>
    sourceIps: Set<string>
    lastAttackTime: string
    trend: number[]
  }>()

  for (const attack of attacks) {
    const protocol = toStringValue(attack.protocol, 'unknown')
    const group = groups.get(protocol) ?? {
      count: 0,
      ports: new Set<number>(),
      honeypots: new Set<string>(),
      sourceIps: new Set<string>(),
      lastAttackTime: '',
      trend: Array.from({ length: 24 }, () => 0)
    }

    group.count += 1
    if (attack.dest_port) group.ports.add(Number(attack.dest_port))
    if (attack.honeypot_type) group.honeypots.add(attack.honeypot_type)
    if (attack.src_ip) group.sourceIps.add(attack.src_ip)
    if (!group.lastAttackTime || Date.parse(attack.event_time) > Date.parse(group.lastAttackTime)) {
      group.lastAttackTime = attack.event_time
    }

    const timestamp = Date.parse(attack.event_time)
    if (Number.isFinite(timestamp)) {
      const hourOffset = Math.floor((now - timestamp) / 3_600_000)
      const index = 23 - hourOffset
      if (index >= 0 && index < 24) group.trend[index] += 1
    }

    groups.set(protocol, group)
  }

  return [...groups.entries()]
    .map(([protocol, group]) => ({
      protocol,
      count: group.count,
      ports: [...group.ports].sort((a, b) => a - b),
      honeypots: [...group.honeypots],
      source_ip_count: group.sourceIps.size,
      last_attack_time: group.lastAttackTime,
      trend: group.trend
    }))
    .sort((a, b) => b.count - a.count)
}

function getMonitorParams(query: TpotMonitorQuery): Record<string, string | number> {
  const params: Record<string, string | number> = {
    range: query.range
  }

  if (query.interval) params.interval = query.interval
  if (query.startTime) params.start_time = query.startTime
  if (query.endTime) params.end_time = query.endTime

  return params
}

function getRequestKey(url: string, params?: Record<string, string | number>): string {
  if (!params) return url
  const query = Object.entries(params)
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([key, value]) => `${key}=${value}`)
    .join('&')
  return query ? `${url}?${query}` : url
}

async function getOrEmpty<T>(
  url: string,
  normalize: (payload: unknown) => T,
  emptyValue: () => T,
  params?: Record<string, string | number>
): Promise<T> {
  const key = getRequestKey(url, params)
  const existing = inFlightRequests.get(key)
  if (existing) return existing as Promise<T>

  const request = tpotClient
    .get(url, { params })
    .then((response) => normalize(response.data))
    .catch((error) => {
      if (isUnauthorizedError(error)) throw error
      logApiUnavailable(url)
      return emptyValue()
    })
    .finally(() => {
      inFlightRequests.delete(key)
    })
  inFlightRequests.set(key, request)

  return request
}

function getMonitorChartsOrEmpty(
  url: string,
  query: TpotMonitorQuery
): Promise<TpotMetricChart[]> {
  if (!monitorApiEnabled) {
    logMonitorApiNotConfigured(url)
    return Promise.resolve([])
  }

  return getOrEmpty(url, normalizeMetricCharts, () => [], getMonitorParams(query))
}

function getOpsOrEmpty<T>(
  url: string,
  normalize: (payload: unknown) => T,
  emptyValue: () => T,
  params?: Record<string, string | number>
): Promise<T> {
  if (!opsApiEnabled) {
    logOpsApiNotConfigured(url)
    return Promise.resolve(emptyValue())
  }

  return getOrEmpty(url, normalize, emptyValue, params)
}

export function isTpotOpsApiEnabled(): boolean {
  return opsApiEnabled
}

export function isTpotMonitorApiEnabled(): boolean {
  return monitorApiEnabled
}

export const isOpsApiEnabled = isTpotOpsApiEnabled
export const isMonitorApiEnabled = isTpotMonitorApiEnabled

export function fetchSecuritySummary(): Promise<SecuritySummary> {
  return getOrEmpty('/stats/summary', normalizeSecuritySummary, cloneSecuritySummary)
}

export async function fetchAssistantChat(
  payload: AssistantChatRequest
): Promise<AssistantChatResponse> {
  const response = await tpotClient.post('/admin/assistant/chat', payload)
  return unwrapData<AssistantChatResponse>(response.data)
}

export async function fetchLatestAttacks(limit = 100): Promise<TpotAttackEvent[]> {
  return getOrEmpty(
    '/attacks/latest',
    (payload) => normalizeAttackList(payload).slice(0, limit),
    () => [],
    { limit }
  )
}

export async function fetchAdminAttackLogs(
  query: AdminAttackLogQuery
): Promise<AdminAttackLogPageResponse> {
  const params: Record<string, string | number> = {
    page: query.page,
    page_size: query.page_size,
    range: query.range,
    sort: query.sort || 'event_time_desc'
  }

  if (query.src_ip) params.src_ip = query.src_ip
  if (query.country) params.country = query.country
  if (query.protocol) params.protocol = query.protocol
  if (query.dest_port !== undefined && query.dest_port !== '') params.dest_port = query.dest_port
  if (query.keyword) params.keyword = query.keyword

  const response = await tpotClient.get('/admin/security/attack-logs', { params })
  return normalizeAdminAttackLogPage(response.data)
}

export function fetchTopIps(limit = 10, range: TpotStatsRange = '24h'): Promise<TopIpItem[]> {
  return getOrEmpty('/stats/top-ips', (payload) => normalizeTopIpItems(payload, limit), () => [], {
    range,
    limit
  })
}

export function fetchTopCountries(limit = 10, range: TpotStatsRange = '24h'): Promise<TopCountryItem[]> {
  return getOrEmpty('/stats/top-countries', (payload) => normalizeTopCountryItems(payload, limit), () => [], {
    range,
    limit
  })
}

export async function fetchProtocolStats(range: TpotStatsRange = '24h'): Promise<ProtocolStatsItem[]> {
  return fetchProtocolTotals(range)
}

export function fetchProtocolTotals(
  range: TpotStatsRange = '24h'
): Promise<ProtocolStatsItem[]> {
  return getOrEmpty('/stats/protocols', normalizeProtocolTotals, () => [], { range })
}

export function fetchCollectorStatus(): Promise<CollectorStatus> {
  return getOpsOrEmpty('/admin/collector/status', normalizeCollectorStatus, cloneCollectorStatus)
}

export async function fetchCollectorRecentRecords(limit = 10): Promise<CollectorRecentRecord[]> {
  return getOpsOrEmpty(
    '/admin/collector/recent-records',
    (payload) => normalizeCollectorRecentRecords(payload).slice(0, limit),
    () => [],
    { limit }
  )
}

export function fetchCollectorDelayTrend(): Promise<OperationTrend> {
  return getOpsOrEmpty('/admin/collector/delay-trend', normalizeOperationTrend, () => ({ ...EMPTY_OPERATION_TREND, labels: [], values: [] }), {
    range: '1h'
  })
}

export function fetchSystemInfo(): Promise<SystemInfo> {
  return getOpsOrEmpty('/admin/system/info', normalizeSystemInfo, cloneSystemInfo)
}

export function fetchMysqlStatus(): Promise<MysqlStatus> {
  return getOpsOrEmpty('/admin/mysql/status', normalizeMysqlStatus, cloneMysqlStatus)
}

export function fetchMysqlWriteTrend(range = '24h'): Promise<MysqlWriteTrendItem[]> {
  return getOpsOrEmpty('/admin/mysql/write-trend', normalizeMysqlWriteTrend, () => [], { range })
}

export function fetchServerStatus(): Promise<ServerStatus> {
  return getOpsOrEmpty('/admin/server/status', normalizeServerStatus, cloneServerStatus)
}

export function fetchServerMetrics(range = '1h'): Promise<ServerMetricItem[]> {
  return getOpsOrEmpty('/admin/server/metrics', normalizeServerMetrics, () => [], { range })
}

export function fetchServicePortStatus(): Promise<ServicePortStatus[]> {
  return getOpsOrEmpty('/admin/server/ports', normalizeServicePortStatus, () => [])
}

export function fetchResourceOverview(): Promise<ResourceOverview> {
  return getOpsOrEmpty('/admin/resource/overview', normalizeResourceOverview, cloneResourceOverview)
}

export async function fetchNotificationStatusSnapshot(): Promise<TpotNotificationStatusSnapshot> {
  if (!opsApiEnabled) {
    return {
      enabled: false,
      collector: { available: false, data: null },
      resources: { available: false, data: null },
      mysql: { available: false, data: null }
    }
  }

  const [collector, resources, mysql] = await Promise.all([
    getNotificationStatusResult('/admin/collector/status', normalizeCollectorStatus),
    getNotificationStatusResult('/admin/resource/overview', normalizeResourceOverview),
    getNotificationStatusResult('/admin/mysql/status', normalizeMysqlStatus)
  ])

  return {
    enabled: true,
    collector,
    resources,
    mysql
  }
}

export function fetchServerMonitorCharts(
  query: TpotMonitorQuery = { range: '1h', interval: '1m' }
): Promise<TpotMetricChart[]> {
  return getMonitorChartsOrEmpty('/admin/monitor/server', query)
}

export function fetchMysqlMonitorCharts(
  query: TpotMonitorQuery = { range: '1h', interval: '1m' }
): Promise<TpotMetricChart[]> {
  return getMonitorChartsOrEmpty('/admin/monitor/mysql', query)
}

export function fetchCollectorMonitorCharts(
  query: TpotMonitorQuery = { range: '1h', interval: '1m' }
): Promise<TpotMetricChart[]> {
  return getMonitorChartsOrEmpty('/admin/monitor/collector', query)
}

export function fetchWriteTrend(): Promise<OperationTrend> {
  return getOpsOrEmpty('/admin/mysql/write-rate', normalizeOperationTrend, () => ({ ...EMPTY_OPERATION_TREND, labels: [], values: [] }), {
    range: '24h'
  })
}

export const getCollectorRecentRecords = fetchCollectorRecentRecords
export const getCollectorDelayTrend = fetchCollectorDelayTrend
export const getMysqlStatus = fetchMysqlStatus
export const getMysqlWriteTrend = fetchMysqlWriteTrend
export const getServerStatus = fetchServerStatus
export const getServerMetrics = fetchServerMetrics
export const getServicePortStatus = fetchServicePortStatus
export const getResourceOverview = fetchResourceOverview
export const getServerMonitorCharts = fetchServerMonitorCharts
export const getMysqlMonitorCharts = fetchMysqlMonitorCharts
export const getCollectorMonitorCharts = fetchCollectorMonitorCharts
