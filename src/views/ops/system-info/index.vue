<template>
  <div class="system-info-page">
    <ElCard class="page-title-card" shadow="never">
      <div class="page-title-row">
        <div>
          <div class="page-title">{{ t('tpot.systemInfo.title') }}</div>
          <div class="page-subtitle">
            {{ t('tpot.systemInfo.subtitle') }}
          </div>
        </div>
        <div class="page-actions">
          <ElTag effect="plain">{{ updatedTimeText }}</ElTag>
          <ElButton @click="goResourceMonitor">{{ t('tpot.systemInfo.viewTrends') }}</ElButton>
          <ElButton type="primary" :loading="loading" :disabled="!opsApiEnabled" @click="loadData">
            {{ t('tpot.systemInfo.refresh') }}
          </ElButton>
        </div>
      </div>
    </ElCard>

    <ElAlert
      v-if="!opsApiEnabled"
      class="ops-state"
      :title="t('tpot.systemInfo.disabledTitle')"
      :description="t('tpot.systemInfo.disabledDesc')"
      type="info"
      :closable="false"
      show-icon
    />

    <template v-else>
      <ElRow :gutter="16">
        <ElCol :xs="24" :md="12">
          <ElCard class="health-overview-card" shadow="never" v-loading="loading">
            <div class="health-overview-label">全局健康评分</div>
            <div class="health-score-row">
              <strong>{{ healthScore }}</strong>
              <span>/ 100</span>
              <ElTag :type="healthScoreTagType" effect="light">{{ healthScoreText }}</ElTag>
            </div>
            <div class="health-overview-desc">{{ healthScoreDesc }}</div>
          </ElCard>
        </ElCol>
        <ElCol :xs="24" :md="12">
          <ElCard class="health-overview-card" shadow="never" v-loading="loading">
            <div class="health-overview-label">异常项</div>
            <div class="health-score-row">
              <strong>{{ anomalyItems.length }}</strong>
              <span>项</span>
              <ElButton size="small" link type="primary" @click="goCollectorStatus">查看采集链路</ElButton>
            </div>
            <div class="health-overview-desc">{{ anomalySummary }}</div>
          </ElCard>
        </ElCol>
      </ElRow>

      <OpsHealthSummary :items="healthItems" :loading="loading" />

      <ElCard class="summary-card" shadow="never">
        <template #header>
          <div class="card-header">
            <div>
              <div class="card-title">{{ t('tpot.systemInfo.hostOverview') }}</div>
              <div class="card-subtitle">{{ t('tpot.systemInfo.hostOverviewDesc') }}</div>
            </div>
            <ElTag :type="getResourceStatusType(server.status)" effect="light">
              {{ getResourceStatusText(server.status) }}
            </ElTag>
          </div>
        </template>

        <div class="metric-grid" v-loading="loading">
          <div v-for="item in hostMetrics" :key="item.label" class="metric-item metric-item--progress">
            <div class="metric-item-head">
              <span>{{ item.label }}</span>
              <strong>{{ item.valueText }}</strong>
            </div>
            <ElProgress
              :percentage="item.value"
              :status="item.status"
              :show-text="false"
              :stroke-width="8"
            />
          </div>
          <div class="metric-item metric-item--plain">
            <span>{{ t('tpot.systemInfo.uptime') }}</span>
            <strong>{{ server.uptime || '-' }}</strong>
          </div>
        </div>
      </ElCard>

      <ElCard class="summary-card" shadow="never">
        <template #header>
          <div class="card-header">
            <div>
              <div class="card-title">{{ t('tpot.systemInfo.basicInfo') }}</div>
              <div class="card-subtitle">{{ t('tpot.systemInfo.basicInfoDesc') }}</div>
            </div>
          </div>
        </template>

        <ElDescriptions :column="2" border v-loading="loading">
          <ElDescriptionsItem label="FastAPI">
            <ElTag :type="getResourceStatusType(info.api_status)" effect="light">
              {{ getResourceStatusText(info.api_status) }}
            </ElTag>
            <span class="inline-value">{{ apiAddress }}</span>
            <ElButton class="copy-button" link type="primary" @click="copyText(apiAddress)">
              <ArtSvgIcon icon="ri:file-copy-line" />
            </ElButton>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.systemInfo.adminUi')">
            <span>{{ adminOrigin }}</span>
            <ElButton class="copy-button" link type="primary" @click="copyText(adminOrigin)">
              <ArtSvgIcon icon="ri:file-copy-line" />
            </ElButton>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.systemInfo.environment')">{{ displayEnvironment }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.systemInfo.database')">
            <span>{{ databaseName }}</span>
            <ElButton class="copy-button" link type="primary" @click="copyText(databaseName)">
              <ArtSvgIcon icon="ri:file-copy-line" />
            </ElButton>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="Python">{{ info.python_version || '-' }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.systemInfo.fastapiVersion')">
            <span>{{ info.fastapi_version || '-' }}</span>
            <ElButton class="copy-button" link type="primary" @click="copyText(info.fastapi_version || '-')">
              <ArtSvgIcon icon="ri:file-copy-line" />
            </ElButton>
          </ElDescriptionsItem>
        </ElDescriptions>
      </ElCard>

      <ElCard class="summary-card" shadow="never">
        <template #header>
          <div class="card-header">
            <div>
              <div class="card-title">{{ t('tpot.systemInfo.portSummary') }}</div>
              <div class="card-subtitle">{{ t('tpot.systemInfo.portSummaryDesc') }}</div>
            </div>
            <ElButton size="small" @click="goCollectorStatus">{{ t('tpot.systemInfo.viewCollector') }}</ElButton>
          </div>
        </template>

        <ElTable :data="servicePorts" height="320" scrollbar-always-on v-loading="loading">
          <ElTableColumn prop="name" :label="t('tpot.systemInfo.service')" min-width="130" />
          <ElTableColumn prop="host" :label="t('tpot.systemInfo.host')" min-width="120" />
          <ElTableColumn prop="port" :label="t('tpot.common.port')" width="90" />
          <ElTableColumn label="预期状态" width="110">
            <template #default="{ row }">
              <ElTag :type="getResourceStatusType(getExpectedStatus(row))" effect="plain">
                {{ getExpectedStatusText(row) }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn label="实际监听" width="110">
            <template #default="{ row }">
              <ElTag :type="getListeningTagType(row)" effect="light">
                {{ getListeningText(row) }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn prop="status" :label="t('tpot.common.status')" width="110">
            <template #default="{ row }">
              <ElTag :type="getResourceStatusType(row.status)" effect="light">
                {{ getResourceStatusText(row.status) }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn label="进程名" min-width="130" show-overflow-tooltip>
            <template #default="{ row }">{{ row.process_name || '未上报' }}</template>
          </ElTableColumn>
          <ElTableColumn label="PID" width="90">
            <template #default="{ row }">{{ row.pid ?? '未上报' }}</template>
          </ElTableColumn>
          <ElTableColumn label="最近探测" min-width="160">
            <template #default="{ row }">{{ formatProbeTime(row) }}</template>
          </ElTableColumn>
          <ElTableColumn :label="t('tpot.systemInfo.description')" min-width="220" show-overflow-tooltip>
            <template #default="{ row }">{{ getServiceDescription(row) }}</template>
          </ElTableColumn>
        </ElTable>
      </ElCard>
    </template>
  </div>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import {
    fetchCollectorStatus,
    fetchMysqlStatus,
    fetchServerStatus,
    fetchServicePortStatus,
    fetchSystemInfo,
    isTpotOpsApiEnabled
  } from '@/api/tpot'
  import type { CollectorStatus, MysqlStatus, ServerStatus, ServicePortStatus, SystemInfo } from '@/types/tpot'
  import {
    formatDateTime,
    formatNumber,
    formatPercent,
    getResourceStatusText,
    getResourceStatusType
  } from '@/utils/tpotDisplay'
  import OpsHealthSummary from '../components/OpsHealthSummary.vue'

  defineOptions({ name: 'SystemInfo' })

  const { t } = useI18n()
  const router = useRouter()
  const loading = ref(false)
  const adminOrigin = window.location.origin
  const opsApiEnabled = isTpotOpsApiEnabled()

  const info = ref<SystemInfo>({
    service_name: '',
    environment: '',
    api_status: 'unknown',
    api_base_url: '',
    api_host: '',
    api_port: null,
    database_name: '',
    python_version: '',
    fastapi_version: '',
    backend_version: '',
    admin_version: '',
    started_at: ''
  })

  const mysql = ref<MysqlStatus>({
    status: 'unknown',
    database: '',
    table: '',
    total_rows: 0,
    latest_event_time: '',
    latest_created_at: '',
    last_5m_rows: 0,
    last_1h_rows: 0,
    last_24h_rows: 0,
    table_status: []
  })

  const collector = ref<CollectorStatus>({
    status: 'unknown',
    collector_path: '',
    script_path: '',
    database: '',
    table: '',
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
    note: ''
  })

  const server = ref<ServerStatus>({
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
    note: ''
  })

  const servicePorts = ref<ServicePortStatus[]>([])

  const portStatus = computed(() => {
    const getStatus = (name: string) => servicePorts.value.find((item) => item.name === name)?.status || 'unknown'
    return {
      redis: getStatus('Redis'),
      ssh: getStatus('SSH Tunnel')
    }
  })

  const healthCheckItems = computed(() => [
    {
      title: 'FastAPI',
      status: info.value.api_status,
      value: `${info.value.api_host || '-'}:${info.value.api_port || '-'}`,
      desc: t('tpot.systemInfo.apiService'),
      updatedAt: formatDateTime(info.value.started_at),
      icon: 'ri:cloud-line'
    },
    {
      title: 'MySQL',
      status: mysql.value.status,
      value: t('tpot.common.rowsValue', { count: formatNumber(mysql.value.total_rows) }),
      desc: mysql.value.database || 'tpot_db',
      updatedAt: formatDateTime(mysql.value.latest_created_at),
      icon: 'ri:database-line'
    },
    {
      title: 'Redis',
      status: portStatus.value.redis,
      value: '6379',
      desc: t('tpot.systemInfo.redisDesc'),
      updatedAt: t('tpot.systemInfo.localPortProbe'),
      icon: 'ri:broadcast-line'
    },
    {
      title: 'Collector',
      status: collector.value.status,
      value: getResourceStatusText(collector.value.status),
      desc: collector.value.running
        ? t('tpot.systemInfo.backendManaged')
        : t('tpot.systemInfo.waitingRuntime'),
      updatedAt: formatDateTime(collector.value.startup_time_utc),
      icon: 'ri:loop-left-line'
    },
    {
      title: 'SSH 64298',
      status: portStatus.value.ssh,
      value: '64298',
      desc: t('tpot.systemInfo.sshDesc'),
      updatedAt: t('tpot.systemInfo.localPortProbe'),
      icon: 'ri:route-line'
    },
    {
      title: t('tpot.systemInfo.hostResources'),
      status: server.value.status,
      value: formatPercent(server.value.cpu_usage),
      desc: t('tpot.systemInfo.resourceUsage', {
        memory: formatPercent(server.value.memory_usage),
        disk: formatPercent(server.value.disk_usage)
      }),
      updatedAt: server.value.uptime || '-',
      icon: 'ri:server-line'
    }
  ])

  const healthItems = computed(() =>
    healthCheckItems.value.filter((item) =>
      item.title === 'FastAPI' || item.title === t('tpot.systemInfo.hostResources')
    )
  )

  const healthStatusScores: Record<string, number> = {
    success: 100,
    primary: 90,
    info: 75,
    warning: 55,
    danger: 20
  }

  const healthScore = computed(() => {
    if (!healthCheckItems.value.length) return 0
    const total = healthCheckItems.value.reduce((sum, item) => {
      const type = getResourceStatusType(item.status)
      return sum + (healthStatusScores[type] ?? 60)
    }, 0)
    return Math.round(total / healthCheckItems.value.length)
  })

  const anomalyItems = computed(() =>
    healthCheckItems.value.filter((item) => ['warning', 'danger'].includes(getResourceStatusType(item.status)))
  )

  const healthScoreTagType = computed(() => {
    if (healthScore.value >= 90) return 'success'
    if (healthScore.value >= 70) return 'warning'
    return 'danger'
  })

  const healthScoreText = computed(() => {
    if (healthScore.value >= 90) return '健康'
    if (healthScore.value >= 70) return '需关注'
    return '异常'
  })

  const healthScoreDesc = computed(() => {
    if (!anomalyItems.value.length) return '所有关键依赖当前无异常。'
    return `需关注 ${anomalyItems.value.map((item) => item.title).join('、')}。`
  })

  const anomalySummary = computed(() => {
    if (!anomalyItems.value.length) return '未发现离线、等待或告警状态。'
    return anomalyItems.value.map((item) => `${item.title}: ${getResourceStatusText(item.status)}`).join('；')
  })

  const displayEnvironment = computed(() => {
    const value = info.value.environment
    if (value === 'development') return t('tpot.systemInfo.development')
    if (value === 'production') return t('tpot.systemInfo.production')
    return value || '-'
  })

  const apiAddress = computed(() => `${info.value.api_host || '-'}:${info.value.api_port || '-'}`)

  const databaseName = computed(() => info.value.database_name || mysql.value.database || '-')

  const updatedTimeText = computed(() =>
    `${t('tpot.common.updated')}: ${formatDateTime(info.value.app_time || info.value.started_at)}`
  )

  const hostMetrics = computed(() => [
    {
      label: 'CPU',
      value: clampPercent(server.value.cpu_usage),
      valueText: formatPercent(server.value.cpu_usage),
      status: getProgressStatus(server.value.cpu_usage)
    },
    {
      label: t('tpot.systemInfo.memory'),
      value: clampPercent(server.value.memory_usage),
      valueText: formatPercent(server.value.memory_usage),
      status: getProgressStatus(server.value.memory_usage)
    },
    {
      label: t('tpot.systemInfo.disk'),
      value: clampPercent(server.value.disk_usage),
      valueText: formatPercent(server.value.disk_usage),
      status: getProgressStatus(server.value.disk_usage)
    }
  ])

  function clampPercent(value?: number | null) {
    return Math.max(0, Math.min(100, Math.round(value ?? 0)))
  }

  function getProgressStatus(value?: number | null): 'success' | 'warning' | 'exception' {
    const percent = clampPercent(value)
    if (percent >= 90) return 'exception'
    if (percent >= 75) return 'warning'
    return 'success'
  }

  async function copyText(value: string) {
    if (!value || value === '-') return

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = value
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      ElMessage.success(t('tpot.common.copied'))
    } catch {
      ElMessage.error(t('tpot.common.copyFailed'))
    }
  }

  function goResourceMonitor() {
    router.push('/ops/resource-monitor')
  }

  function goCollectorStatus() {
    router.push('/ops/collector-status')
  }

  function getServiceDescription(row: ServicePortStatus) {
    const key = `${row.name}:${row.description || ''}`.toLowerCase()
    if (key.includes('fastapi')) return t('tpot.systemInfo.fastapiBackend')
    if (key.includes('attack map')) return t('tpot.systemInfo.attackMapDevServer')
    if (key.includes('art design pro') || key.includes('admin')) return t('tpot.systemInfo.adminDevServer')
    if (key.includes('mysql')) return t('tpot.systemInfo.mysqlService')
    if (key.includes('redis')) return t('tpot.systemInfo.redisService')
    if (key.includes('ssh') || key.includes('elasticsearch')) return t('tpot.systemInfo.sshTunnelService')
    return row.description || '-'
  }

  function getExpectedStatus(row: ServicePortStatus) {
    return row.expected_status || 'online'
  }

  function getExpectedStatusText(row: ServicePortStatus) {
    const expected = getExpectedStatus(row)
    if (expected === 'online') return '应监听'
    if (expected === 'configured') return '应配置'
    if (expected === 'offline') return '应关闭'
    return getResourceStatusText(expected)
  }

  function getListeningText(row: ServicePortStatus) {
    if (row.listening === true) return '监听中'
    if (row.listening === false) return '未监听'
    if (row.status === 'online') return '监听中'
    if (row.status === 'offline') return '未监听'
    return '未上报'
  }

  function getListeningTagType(row: ServicePortStatus) {
    const text = getListeningText(row)
    if (text === '监听中') return 'success'
    if (text === '未监听') return getExpectedStatus(row) === 'offline' ? 'info' : 'danger'
    return 'info'
  }

  function formatProbeTime(row: ServicePortStatus) {
    const value = row.checked_at || row.updated_at || info.value.app_time || info.value.started_at
    return value ? formatDateTime(value) : '未上报'
  }

  async function loadData() {
    if (!opsApiEnabled) {
      loading.value = false
      return
    }

    loading.value = true
    try {
      const [systemData, serverData, portData, mysqlData, collectorData] = await Promise.all([
        fetchSystemInfo(),
        fetchServerStatus(),
        fetchServicePortStatus(),
        fetchMysqlStatus(),
        fetchCollectorStatus()
      ])

      info.value = systemData
      server.value = serverData
      servicePorts.value = portData
      mysql.value = mysqlData
      collector.value = collectorData
    } finally {
      loading.value = false
    }
  }

  onMounted(loadData)
</script>

<style scoped lang="scss">
  .system-info-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .page-title-card,
  .summary-card,
  .health-overview-card,
  .ops-state {
    border-radius: 8px;
  }

  .page-title-row,
  .card-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
  }

  .page-title {
    color: var(--art-gray-900);
    font-size: 18px;
    font-weight: 700;
  }

  .page-subtitle,
  .card-subtitle {
    margin-top: 6px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .page-actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 10px;
  }

  .card-title {
    color: var(--art-gray-900);
    font-size: 15px;
    font-weight: 600;
  }

  .health-overview-label {
    color: var(--art-gray-600);
    font-size: 13px;
  }

  .health-score-row {
    display: flex;
    align-items: baseline;
    gap: 8px;
    margin-top: 8px;
  }

  .health-score-row strong {
    color: var(--art-gray-900);
    font-size: 30px;
    line-height: 1;
  }

  .health-score-row span {
    color: var(--art-gray-500);
    font-size: 13px;
  }

  .health-overview-desc {
    margin-top: 10px;
    overflow: hidden;
    color: var(--art-gray-500);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .inline-value {
    margin-left: 8px;
  }

  .copy-button {
    margin-left: 6px;
    vertical-align: middle;
  }

  .metric-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
    gap: 12px;
  }

  .metric-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 14px;
    border: 1px solid var(--art-card-border);
    border-radius: 8px;
    color: var(--art-gray-600);
    background: var(--art-main-bg-color);
  }

  .metric-item strong {
    color: var(--art-gray-900);
    font-size: 18px;
  }

  .metric-item--progress {
    align-items: stretch;
    flex-direction: column;
    justify-content: center;
  }

  .metric-item--plain {
    align-items: center;
  }

  .metric-item-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  @media screen and (width <= 768px) {
    .page-title-row,
    .card-header {
      flex-direction: column;
    }

    .page-actions {
      flex-wrap: wrap;
    }
  }
</style>
