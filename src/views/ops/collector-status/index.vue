<template>
  <div class="collector-page">
    <ElCard class="page-title-card" shadow="never">
      <div class="page-title-row">
        <div>
          <div class="page-title">{{ t('tpot.collector.title') }}</div>
          <div class="page-subtitle">
            {{ t('tpot.collector.subtitle') }}
          </div>
        </div>
        <div class="page-actions">
          <ElTag effect="plain">{{ updatedTimeText }}</ElTag>
          <ElButton type="primary" :loading="loading" :disabled="!opsApiEnabled" @click="loadData">
            {{ t('tpot.collector.refresh') }}
          </ElButton>
        </div>
      </div>
    </ElCard>

    <ElAlert
      v-if="!opsApiEnabled"
      class="ops-state"
      :title="t('tpot.collector.disabledTitle')"
      :description="t('tpot.collector.disabledDesc')"
      type="info"
      :closable="false"
      show-icon
    />

    <template v-else>
      <OpsHealthSummary :items="collectorHealthItems" :loading="loading" />

      <CollectorPipelinePanel :collector="collector" :loading="loading" />

      <CollectorDelayPanel
        :collector="collector"
        :delayTrend="delayTrend"
        :writeTrend="writeTrend"
        :loading="loading"
      />

      <CollectorRecentRecords :records="recentRecords" :loading="loading" />
    </template>
  </div>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import {
    fetchCollectorDelayTrend,
    fetchCollectorRecentRecords,
    fetchCollectorStatus,
    fetchWriteTrend,
    isTpotOpsApiEnabled
  } from '@/api/tpot'
  import type { CollectorRecentRecord, CollectorStatus, OperationTrend } from '@/types/tpot'
  import {
    formatDateTime,
    formatNumber,
    getResourceStatusText
  } from '@/utils/tpotDisplay'
  import CollectorDelayPanel from '../components/CollectorDelayPanel.vue'
  import CollectorPipelinePanel from '../components/CollectorPipelinePanel.vue'
  import CollectorRecentRecords from '../components/CollectorRecentRecords.vue'
  import OpsHealthSummary from '../components/OpsHealthSummary.vue'

  defineOptions({ name: 'CollectorStatus' })

  const { t } = useI18n()
  const loading = ref(false)
  const opsApiEnabled = isTpotOpsApiEnabled()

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

  const delayTrend = ref<OperationTrend>({
    labels: [],
    values: []
  })

  const writeTrend = ref<OperationTrend>({
    labels: [],
    values: []
  })

  const recentRecords = ref<CollectorRecentRecord[]>([])

  const sshDiagnostic = computed(() => getSshDiagnostic(collector.value))

  const collectorProcessStatus = computed(() => {
    if (collector.value.running) return 'running'
    if (collector.value.status === 'starting') return 'starting'
    if (collector.value.status) return collector.value.status
    return 'stopped'
  })

  const collectorProcessDescription = computed(() => {
    if (collector.value.running) return t('tpot.collector.managedByLifespan')
    if (collector.value.status === 'waiting_for_ssh') return t('tpot.collector.waitingSshMessage')
    if (collector.value.status === 'waiting_for_redis') return t('tpot.collector.waitingRedisMessage')
    if (collector.value.status === 'waiting_for_mysql') return t('tpot.collector.waitingMysqlMessage')
    if (collector.value.status === 'duplicate_blocked') return t('tpot.collector.duplicateMessage')
    if (collector.value.status === 'starting') return t('tpot.collector.startingMessage')
    if (collector.value.status === 'disabled' || collector.value.status === 'manual') return t('tpot.collector.disabledMessage')
    if (collector.value.status === 'error') return t('tpot.collector.errorMessage')
    if (collector.value.status === 'stopped') return t('tpot.collector.stoppedMessage')
    return collector.value.message || collector.value.note || t('tpot.collector.waitingOrStopped')
  })

  const esTunnelStatus = computed(() => {
    if (collector.value.status === 'waiting_for_ssh') return 'warning'
    if (collector.value.last_error && /64298|elasticsearch|connection/i.test(collector.value.last_error)) return 'warning'
    return 'connected'
  })

  const redisStreamStatus = computed(() => {
    if (collector.value.status === 'waiting_for_redis') return 'warning'
    if (collector.value.transport && collector.value.transport !== 'redis') return 'configured'
    return 'connected'
  })

  const mysqlWriteStatus = computed(() => {
    if (collector.value.status === 'waiting_for_mysql') return 'warning'
    if (collector.value.latest_mysql_write_time || collector.value.latest_mysql_time) return 'connected'
    return 'warning'
  })

  const collectorHealthItems = computed(() => [
    {
      title: 'ES 隧道状态',
      status: esTunnelStatus.value,
      value: '64298',
      desc: sshDiagnostic.value.reason,
      updatedAt: sshDiagnostic.value.nextStep,
      icon: 'ri:route-line'
    },
    {
      title: 'Collector 进程状态',
      status: collectorProcessStatus.value,
      value: getResourceStatusText(collectorProcessStatus.value),
      desc: collectorProcessDescription.value,
      updatedAt: formatDateTime(collector.value.startup_time_utc),
      icon: 'ri:loop-left-line'
    },
    {
      title: t('tpot.collector.redisStream'),
      status: redisStreamStatus.value,
      value: collector.value.redis_stream || 'tpot:attacks',
      desc: t('tpot.collector.transportValue', { value: collector.value.transport || 'redis' }),
      updatedAt: t('tpot.collector.queueValue', {
        count: formatNumber(collector.value.pending_publish_queue || 0)
      }),
      icon: 'ri:broadcast-line'
    },
    {
      title: t('tpot.collector.mysqlWrite'),
      status: mysqlWriteStatus.value,
      value: formatNumber(collector.value.rows_written || 0),
      desc: t('tpot.collector.runtimeRows'),
      updatedAt: formatDateTime(collector.value.latest_mysql_write_time || collector.value.latest_mysql_time),
      icon: 'ri:database-line'
    }
  ])

  const updatedTimeText = computed(() =>
    `${t('tpot.common.updated')}: ${formatDateTime(
      collector.value.latest_mysql_write_time ||
      collector.value.latest_mysql_time ||
      collector.value.latest_event_time ||
      collector.value.startup_time_utc
    )}`
  )

  function getSshDiagnostic(status: CollectorStatus) {
    const error = status.last_error || ''
    const normalized = error.toLowerCase()
    if (status.status !== 'waiting_for_ssh' && !error) {
      return {
        reason: status.es_url || 'ES 隧道已配置',
        nextStep: '保持隧道进程运行'
      }
    }
    if (/permission denied|identity|key|passphrase|auth/i.test(error)) {
      return {
        reason: '密钥不可用或 SSH 认证失败',
        nextStep: '检查本机 SSH 私钥权限与远端授权'
      }
    }
    if (/refused|10061|actively refused|connectex/.test(normalized)) {
      return {
        reason: '本地端口 64298 未连通',
        nextStep: '启动或恢复 Elasticsearch SSH 隧道'
      }
    }
    if (/closed|reset|broken pipe/.test(normalized)) {
      return {
        reason: 'SSH 隧道连接被关闭',
        nextStep: '重建隧道并检查远端 64295 可达性'
      }
    }
    if (/timed out|timeout|unreachable|no route/.test(normalized)) {
      return {
        reason: '远端隧道连接超时或不可达',
        nextStep: '检查网络、远端主机和防火墙'
      }
    }
    if (status.status === 'waiting_for_ssh') {
      return {
        reason: '隧道进程不存在或尚未就绪',
        nextStep: '通过启动器重建 SSH 64298 转发'
      }
    }
    return {
      reason: error || status.es_url || 'ES 隧道状态未知',
      nextStep: '查看 Collector 日志确认最新探测结果'
    }
  }

  async function loadData() {
    if (!opsApiEnabled) {
      loading.value = false
      return
    }

    loading.value = true
    try {
      const [collectorData, delayTrendData, writeTrendData, recordsData] = await Promise.all([
        fetchCollectorStatus(),
        fetchCollectorDelayTrend(),
        fetchWriteTrend(),
        fetchCollectorRecentRecords(10)
      ])

      collector.value = collectorData
      delayTrend.value = delayTrendData
      writeTrend.value = writeTrendData
      recentRecords.value = recordsData
    } finally {
      loading.value = false
    }
  }

  onMounted(loadData)
</script>

<style scoped lang="scss">
  .collector-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .page-title-card,
  .ops-state {
    border-radius: 8px;
  }

  .page-title-row {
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

  .page-subtitle {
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

  @media screen and (width <= 768px) {
    .page-title-row {
      flex-direction: column;
    }

    .page-actions {
      flex-wrap: wrap;
    }
  }
</style>
