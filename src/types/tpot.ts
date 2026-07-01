export interface TpotAttackEvent {
  id: string
  event_time: string
  event_time_cn?: string
  src_ip: string
  src_port?: number
  src_country: string
  src_country_code?: string
  src_city?: string
  src_latitude?: number
  src_longitude?: number
  src_asn?: string
  src_as_org?: string
  target_public_ip?: string
  target_internal_ip?: string
  target_hostname?: string
  target_country?: string
  target_city?: string
  target_latitude?: number
  target_longitude?: number
  protocol: string
  dest_port: number
  honeypot_type: string
  action?: string
  status?: string
  username?: string
  password?: string
  ip_reputation?: string
  es_index?: string
  es_doc_id?: string
  log_path?: string
  command?: string
  http_method?: string
  http_uri?: string
  http_host?: string
  user_agent?: string
  raw_json?: unknown
}

export interface AdminAttackLogItem {
  id: number
  es_doc_id: string
  event_time: string
  event_time_cn: string
  created_at: string
  src_ip: string
  src_port?: number | null
  src_country: string
  src_country_code?: string
  src_city?: string
  src_asn?: string
  src_as_org?: string
  dest_ip: string
  dest_port: number
  protocol: string
  honeypot: string
  honeypot_type: string
  target_public_ip: string
  target_internal_ip?: string
  target_hostname?: string
  attack_type: string
  action?: string
  status?: string
  username?: string
  password?: string
  ip_reputation?: string
  http_method?: string
  http_uri?: string
  http_host?: string
  user_agent?: string
  es_index?: string
  log_path?: string
  raw_json?: unknown
}

export interface AdminAttackLogQuery {
  page: number
  page_size: number
  range: TpotStatsRange
  src_ip?: string
  country?: string
  protocol?: string
  dest_port?: number | string
  keyword?: string
  sort?: string
}

export interface AdminAttackLogPageResponse {
  items: AdminAttackLogItem[]
  total: number
  page: number
  page_size: number
  range: TpotStatsRange
}

export interface SecuritySummary {
  total_attacks: number
  last_minute: number
  last_hour: number
  last_24h: number
  unique_ips: number
  unique_countries: number
  top_protocol: string
  last_attack_time: string
  latest_event_time?: string
  latest_data_age_seconds?: number | null
  has_recent_24h_data?: boolean
}

export interface TopIpItem {
  src_ip: string
  count: number
  country: string
  city: string
  asn: string
  as_org: string
  protocols: string[]
  ports: number[]
  credentials: string[]
  first_seen: string
  last_seen: string
}

export interface TopCountryItem {
  country: string
  country_code: string
  count: number
  top_protocol: string
  last_attack_time: string
}

export interface ProtocolStatsItem {
  protocol: string
  count: number
  ports: number[]
  honeypots: string[]
  source_ip_count: number
  last_attack_time: string
  trend: number[]
}

export type CollectorHealth =
  | 'active'
  | 'running'
  | 'delayed'
  | 'stopped'
  | 'unknown'
  | 'disabled'
  | 'manual'
  | 'starting'
  | 'waiting_for_ssh'
  | 'waiting_for_redis'
  | 'waiting_for_mysql'
  | 'duplicate_blocked'
  | 'error'

export interface CollectorStatus {
  status: CollectorHealth
  collector_path: string
  script_path: string
  database: string
  table: string
  latest_mysql_time: string
  latest_event_time: string
  latest_created_at: string
  latest_es_index: string
  latest_es_doc_id: string
  enabled?: boolean
  autostart?: boolean
  running?: boolean
  transport?: string
  es_url?: string
  redis_stream?: string
  startup_time_utc?: string
  rows_written?: number
  latest_mysql_write_time?: string
  last_error?: string
  pending_publish_queue?: number
  rows_last_1m?: number
  rows_last_5m?: number
  rows_last_1h?: number
  message?: string
  inserted_5m: number
  inserted_1h: number
  inserted_24h: number
  total_rows: number
  delay_seconds: number
  ingest_delay_seconds: number
  note: string
}

export interface SystemInfo {
  service_name: string
  environment: string
  api_status: string
  api_base_url: string
  api_host: string
  api_port: number | null
  database_name: string
  python_version: string
  fastapi_version: string
  backend_version: string
  admin_version: string
  started_at: string
  app_time?: string
  hostname?: string
  platform?: string
  platform_version?: string
  boot_time?: string
  uptime_seconds?: number
  timezone?: string
}

export interface MysqlTableStatus {
  name: string
  rows: number
  engine: string
  collation: string
  updated_at: string
  data_size?: string
  index_size?: string
}

export interface MysqlStatus {
  status: 'connected' | 'warning' | 'disconnected' | 'unknown'
  database: string
  table: string
  total_rows: number
  latest_event_time: string
  latest_created_at: string
  last_5m_rows: number
  last_1h_rows: number
  last_24h_rows: number
  table_status: MysqlTableStatus[]
}

export interface ServerStatus {
  status: 'running' | 'configured' | 'warning' | 'offline' | 'unknown'
  provider: string
  region: string
  public_ip: string
  ssh_port: number | null
  tpot_web_port: number | null
  elasticsearch_tunnel_port: number | null
  fastapi_port?: number | null
  admin_port?: number | null
  attack_map_port?: number | null
  cpu_usage: number | null
  memory_usage: number | null
  disk_usage: number | null
  load_average: string | null
  uptime: string | null
  note: string
}

export interface MysqlWriteTrendItem {
  time: string
  rows: number
}

export interface ServerMetricItem {
  time: string
  cpu: number
  memory: number
  disk: number
  disk_read?: number
  disk_write?: number
  network_in?: number
  network_out?: number
}

export interface ServicePortStatus {
  name: string
  host: string
  port: number
  status: 'online' | 'offline' | 'configured' | 'unknown'
  description?: string
  expected_status?: 'online' | 'offline' | 'configured' | 'unknown'
  listening?: boolean | null
  process_name?: string
  pid?: number | null
  checked_at?: string
  updated_at?: string
}

export interface CollectorRecentRecord {
  id: string
  event_time: string
  created_at: string
  src_ip: string
  protocol: string
  dest_port: number
  honeypot_type: string
  es_index: string
  es_doc_id: string
  status?: string
}

export type ResourceStatus =
  | 'online'
  | 'running'
  | 'active'
  | 'connected'
  | 'configured'
  | 'warning'
  | 'delayed'
  | 'stopped'
  | 'offline'
  | 'disconnected'
  | 'unknown'
  | 'tunnel_required'
  | 'waiting_for_ssh'
  | 'waiting_for_redis'
  | 'waiting_for_mysql'
  | 'duplicate_blocked'
  | 'disabled'
  | 'manual'
  | 'starting'
  | 'error'

export interface ResourceNode {
  name: string
  type: string
  status: ResourceStatus
  description?: string
  metric?: string
}

export interface ResourceEdge {
  source: string
  target: string
}

export interface ResourceOverview {
  nodes: ResourceNode[]
  edges: ResourceEdge[]
  updated_at: string
  status?: ResourceStatus
}

export interface OperationTrend {
  labels: string[]
  values: number[]
}

export type TpotMonitorRange =
  | '1h'
  | '3h'
  | '6h'
  | '12h'
  | '1d'
  | '3d'
  | '7d'
  | '14d'
  | 'custom'

export type TpotStatsRange = '1m' | '1h' | '24h' | 'all'

export type TpotMonitorObject = 'server' | 'mysql' | 'collector'

export interface TpotMonitorQuery {
  range: TpotMonitorRange
  interval?: string
  startTime?: string
  endTime?: string
}

export interface TpotMetricPoint {
  time: string
  [key: string]: string | number
}

export interface TpotMetricSeries {
  key: string
  name: string
  unit: string
  color?: string
}

export interface TpotMetricChart {
  id: string
  title: string
  unit: string
  series: TpotMetricSeries[]
  data: TpotMetricPoint[]
}

export interface AssistantHistoryMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AssistantChatRequest {
  message: string
  locale: 'zh' | 'en'
  history: AssistantHistoryMessage[]
}

export interface AssistantSource {
  label: string
  path: string
}

export interface AssistantChatResponse {
  answer: string
  intent: string
  generated_at: string
  sources: AssistantSource[]
  suggestions: string[]
}
