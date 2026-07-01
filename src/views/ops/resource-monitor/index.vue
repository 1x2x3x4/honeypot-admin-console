<template>
  <div class="resource-monitor-page">
    <ElCard class="page-title-card" shadow="never">
      <div class="page-title-row">
        <div class="page-title">{{ t('tpot.resourceMonitor.title') }}</div>
        <div class="page-actions">
          <ElTag effect="plain">{{ updatedTimeText }}</ElTag>
          <ElTag effect="plain">{{ activeObjectLabel }} · {{ t('tpot.resourceMonitor.chartCount', { count: charts.length }) }}</ElTag>
        </div>
      </div>
    </ElCard>

    <MonitorToolbar
      v-model:range="range"
      v-model:interval="interval"
      v-model:refreshInterval="refreshInterval"
      v-model:customRange="customRange"
      :loading="loading"
      @refresh="loadCharts"
    />

    <MonitorObjectTabs v-model="activeObject" />

    <ElRow v-if="activeObject === 'server' && summaryItems.length" :gutter="16">
      <ElCol v-for="item in summaryItems" :key="item.title" :xs="24" :md="8">
        <ElCard class="summary-card" shadow="never" v-loading="loading">
          <div class="summary-label">{{ item.title }}</div>
          <div class="summary-value">{{ item.latest }}</div>
          <div class="summary-desc">
            {{ t('tpot.resourceMonitor.avgMax', { avg: item.avg, max: item.max }) }}
          </div>
        </ElCard>
      </ElCol>
    </ElRow>

    <ElAlert
      v-if="!monitorApiEnabled"
      class="monitor-state"
      :title="t('tpot.resourceMonitor.disabledTitle')"
      :description="t('tpot.resourceMonitor.disabledDesc')"
      type="info"
      :closable="false"
      show-icon
    />
    <ElEmpty
      v-else-if="!loading && !charts.length"
      class="monitor-state"
      :description="t('tpot.resourceMonitor.empty')"
      :image-size="96"
    />
    <ServerMonitorPanel
      v-else-if="activeObject === 'server'"
      :charts="displayCharts"
      :loading="loading"
    />
    <MysqlMonitorPanel
      v-else-if="activeObject === 'mysql'"
      :charts="displayCharts"
      :loading="loading"
    />
    <CollectorMonitorPanel
      v-else
      :charts="displayCharts"
      :loading="loading"
    />
  </div>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import {
    fetchCollectorMonitorCharts,
    isTpotMonitorApiEnabled,
    fetchMysqlMonitorCharts,
    fetchServerMonitorCharts
  } from '@/api/tpot'
  import type {
    TpotMetricChart,
    TpotMonitorObject,
    TpotMonitorQuery,
    TpotMonitorRange
  } from '@/types/tpot'
  import CollectorMonitorPanel from './components/CollectorMonitorPanel.vue'
  import MonitorObjectTabs from './components/MonitorObjectTabs.vue'
  import MonitorToolbar from './components/MonitorToolbar.vue'
  import MysqlMonitorPanel from './components/MysqlMonitorPanel.vue'
  import ServerMonitorPanel from './components/ServerMonitorPanel.vue'

  defineOptions({ name: 'ResourceMonitor' })

  const { t } = useI18n()
  const loading = ref(false)
  const range = ref<TpotMonitorRange>('1h')
  const interval = ref('1m')
  const refreshInterval = ref('off')
  const customRange = ref<[Date, Date] | null>(createDefaultCustomRange())
  const activeObject = ref<TpotMonitorObject>('server')
  const charts = ref<TpotMetricChart[]>([])
  const monitorApiEnabled = isTpotMonitorApiEnabled()
  let refreshTimer: number | null = null
  let chartRequestId = 0

  const activeObjectLabel = computed(() => {
    if (activeObject.value === 'mysql') return 'MySQL'
    if (activeObject.value === 'collector') return t('tpot.resourceMonitor.collector')
    return t('tpot.resourceMonitor.server')
  })

  const metricNameMap = computed<Record<string, string>>(() => ({
    'Server Usage': t('tpot.resourceMonitor.serverUsage'),
    'CPU Usage': t('tpot.resourceMonitor.cpuUsage'),
    'Memory Usage': t('tpot.resourceMonitor.memoryUsage'),
    'Disk Usage': t('tpot.resourceMonitor.diskUsage'),
    CPU: 'CPU',
    Memory: t('tpot.systemInfo.memory'),
    Disk: t('tpot.systemInfo.disk')
  }))

  const displayCharts = computed<TpotMetricChart[]>(() =>
    charts.value.map((chart) => ({
      ...chart,
      title: metricNameMap.value[chart.title] || chart.title,
      series: chart.series.map((item) => ({
        ...item,
        name: metricNameMap.value[item.name] || item.name
      }))
    }))
  )

  const summaryItems = computed(() => {
    const chart = displayCharts.value[0]
    if (!chart?.series.length || !chart.data.length) return []
    return chart.series.slice(0, 3).map((series) => {
      const values = chart.data
        .map((point) => Number(point[series.key] ?? 0))
        .filter((value) => !Number.isNaN(value))
      const latest = values.at(-1) ?? 0
      const max = values.length ? Math.max(...values) : 0
      const avg = values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
      return {
        title: series.name,
        latest: formatMetricValue(latest, series.unit || chart.unit),
        avg: formatMetricValue(avg, series.unit || chart.unit),
        max: formatMetricValue(max, series.unit || chart.unit)
      }
    })
  })

  const latestChartTime = computed(() => {
    const times = displayCharts.value
      .map((chart) => chart.data.at(-1)?.time)
      .filter((value): value is string => value !== undefined && value !== null && value !== '')
      .map(String)
    return times.at(-1) || '-'
  })

  const updatedTimeText = computed(() => `${t('tpot.common.updated')}: ${latestChartTime.value}`)

  function formatMetricValue(value: number, unit: string) {
    const formatted = Number.isInteger(value) ? String(value) : value.toFixed(1)
    return `${formatted}${unit || ''}`
  }

  const monitorQuery = computed<TpotMonitorQuery>(() => {
    const query: TpotMonitorQuery = {
      range: range.value,
      interval: interval.value
    }

    if (range.value === 'custom' && customRange.value) {
      query.startTime = formatLocalDateTime(customRange.value[0])
      query.endTime = formatLocalDateTime(customRange.value[1])
    }

    return query
  })

  function createDefaultCustomRange(): [Date, Date] {
    const end = new Date()
    const start = new Date(end.getTime() - 60 * 60 * 1000)
    return [start, end]
  }

  function formatLocalDateTime(value: Date) {
    const pad = (item: number) => String(item).padStart(2, '0')
    return [
      value.getFullYear(),
      pad(value.getMonth() + 1),
      pad(value.getDate())
    ].join('-') + `T${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`
  }

  function getRefreshMs(value: string) {
    if (value === '30s') return 30_000
    if (value === '1m') return 60_000
    if (value === '5m') return 300_000
    return 0
  }

  function clearRefreshTimer() {
    if (!refreshTimer) return
    window.clearInterval(refreshTimer)
    refreshTimer = null
  }

  function setupRefreshTimer() {
    clearRefreshTimer()
    if (!monitorApiEnabled) return
    const ms = getRefreshMs(refreshInterval.value)
    if (!ms) return
    refreshTimer = window.setInterval(loadCharts, ms)
  }

  async function loadCharts() {
    const requestId = ++chartRequestId
    if (!monitorApiEnabled) {
      charts.value = []
      loading.value = false
      return
    }

    loading.value = true
    try {
      let nextCharts: TpotMetricChart[]
      if (activeObject.value === 'mysql') {
        nextCharts = await fetchMysqlMonitorCharts(monitorQuery.value)
      } else if (activeObject.value === 'collector') {
        nextCharts = await fetchCollectorMonitorCharts(monitorQuery.value)
      } else {
        nextCharts = await fetchServerMonitorCharts(monitorQuery.value)
      }
      if (requestId === chartRequestId) charts.value = nextCharts
    } finally {
      if (requestId === chartRequestId) loading.value = false
    }
  }

  watch([range, interval, activeObject, customRange], loadCharts)
  watch(refreshInterval, setupRefreshTimer)

  onMounted(() => {
    setupRefreshTimer()
    loadCharts()
  })

  onBeforeUnmount(clearRefreshTimer)
</script>

<style scoped lang="scss">
  .resource-monitor-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .page-title-card {
    border-radius: 8px;
  }

  .summary-card {
    border-radius: 8px;
  }

  .page-title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .page-title {
    color: var(--art-gray-900);
    font-size: 18px;
    font-weight: 700;
  }

  .page-actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 10px;
  }

  .monitor-state {
    border-radius: 8px;
  }

  .summary-label {
    color: var(--art-gray-600);
    font-size: 13px;
  }

  .summary-value {
    margin-top: 10px;
    color: var(--art-gray-900);
    font-size: 24px;
    font-weight: 700;
  }

  .summary-desc {
    margin-top: 8px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  @media screen and (width <= 768px) {
    .page-title-row {
      align-items: flex-start;
      flex-direction: column;
    }

    .page-actions {
      flex-wrap: wrap;
    }
  }
</style>
