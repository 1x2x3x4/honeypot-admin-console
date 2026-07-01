<template>
  <ElCard class="pipeline-panel" shadow="never">
    <template #header>
      <div class="panel-header">
        <div>
          <div class="panel-title">{{ t('tpot.collectorPipeline.title') }}</div>
          <div class="panel-subtitle">
            {{ t('tpot.collectorPipeline.subtitle') }}
          </div>
        </div>
        <ElTag effect="plain">ES / Collector / Redis / MySQL</ElTag>
      </div>
    </template>

    <div class="pipeline" v-loading="loading">
      <template v-for="(step, index) in steps" :key="step.title">
        <button class="pipeline-step" type="button" @click="selectedStep = step">
          <div class="step-icon" :class="`tone-${getResourceStatusType(step.status)}`">
            <ArtSvgIcon :icon="step.icon" />
          </div>
          <div class="step-body">
            <div class="step-title">{{ step.title }}</div>
            <ElTooltip :content="step.fullDesc || step.desc" placement="top">
              <div class="step-desc">{{ step.desc }}</div>
            </ElTooltip>
            <ElTag :type="getResourceStatusType(step.status)" effect="light" size="small">
              {{ getResourceStatusText(step.status) }}
            </ElTag>
          </div>
        </button>
        <div v-if="index < steps.length - 1" class="pipeline-arrow">
          <ArtSvgIcon icon="ri:arrow-right-line" />
        </div>
      </template>
    </div>

    <ElDrawer
      v-model="detailVisible"
      :title="selectedStep?.title || '链路详情'"
      size="420px"
      append-to-body
    >
      <ElDescriptions v-if="selectedStep" :column="1" border>
        <ElDescriptionsItem label="状态">
          <ElTag :type="getResourceStatusType(selectedStep.status)" effect="light">
            {{ getResourceStatusText(selectedStep.status) }}
          </ElTag>
        </ElDescriptionsItem>
        <ElDescriptionsItem label="说明">{{ selectedStep.fullDesc || selectedStep.desc }}</ElDescriptionsItem>
        <ElDescriptionsItem v-for="item in selectedStep.details" :key="item.label" :label="item.label">
          <ElText v-if="item.type === 'danger'" type="danger">{{ item.value }}</ElText>
          <span v-else>{{ item.value }}</span>
        </ElDescriptionsItem>
      </ElDescriptions>
    </ElDrawer>
  </ElCard>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import type { CollectorStatus } from '@/types/tpot'
  import {
    formatDateTime,
    formatNumber,
    getResourceStatusText,
    getResourceStatusType
  } from '@/utils/tpotDisplay'

  const props = withDefaults(defineProps<{
    collector: CollectorStatus
    loading?: boolean
  }>(), {
    loading: false
  })
  const { t } = useI18n()
  interface PipelineStep {
    title: string
    desc: string
    fullDesc?: string
    status: string
    icon: string
    details: Array<{
      label: string
      value: string
      type?: 'danger'
    }>
  }

  const selectedStep = ref<PipelineStep | null>(null)
  const detailVisible = computed({
    get: () => Boolean(selectedStep.value),
    set: (visible) => {
      if (!visible) selectedStep.value = null
    }
  })

  const collectorProcessStatus = computed(() => {
    if (props.collector.running) return 'running'
    if (props.collector.status === 'starting') return 'starting'
    if (props.collector.status === 'disabled') return 'disabled'
    return 'stopped'
  })

  const esTunnelStatus = computed(() => {
    if (props.collector.status === 'waiting_for_ssh') return 'warning'
    if (props.collector.last_error && /64298|elasticsearch|connection/i.test(props.collector.last_error)) return 'warning'
    return 'connected'
  })

  const redisStreamStatus = computed(() => {
    if (props.collector.status === 'waiting_for_redis') return 'warning'
    if (props.collector.transport && props.collector.transport !== 'redis') return 'configured'
    return 'connected'
  })

  const mysqlWriteStatus = computed(() => {
    if (props.collector.status === 'waiting_for_mysql') return 'warning'
    if (props.collector.latest_mysql_time || props.collector.latest_mysql_write_time) return 'connected'
    return 'warning'
  })

  const steps = computed<PipelineStep[]>(() => [
    {
      title: 'Elasticsearch',
      desc: props.collector.latest_es_index || t('tpot.collectorPipeline.waitingEsIndex'),
      status: esTunnelStatus.value,
      icon: 'ri:database-2-line',
      details: [
        { label: 'ES 索引', value: props.collector.latest_es_index || '-' },
        { label: '最新 es_doc_id', value: props.collector.latest_es_doc_id || '-' },
        { label: '最新事件时间', value: formatDateTime(props.collector.latest_event_time) }
      ]
    },
    {
      title: t('tpot.collector.sshTunnel'),
      desc: props.collector.es_url || t('tpot.collectorPipeline.manualTunnel'),
      status: esTunnelStatus.value,
      icon: 'ri:route-line',
      details: [
        { label: '隧道地址', value: props.collector.es_url || '127.0.0.1:64298' },
        { label: '最近错误', value: props.collector.last_error || '未上报', type: props.collector.last_error ? 'danger' : undefined },
        { label: '下一步', value: props.collector.status === 'waiting_for_ssh' ? '重建 SSH 64298 转发并确认远端 64295 可达' : '保持隧道进程运行' }
      ]
    },
    {
      title: t('tpot.resourceMonitor.collector'),
      desc: getFileName(props.collector.collector_path || props.collector.script_path),
      fullDesc: props.collector.collector_path || props.collector.script_path || '-',
      status: collectorProcessStatus.value,
      icon: 'ri:loop-left-line',
      details: [
        { label: 'Collector 路径', value: props.collector.collector_path || '-' },
        { label: '脚本路径', value: props.collector.script_path || '-' },
        { label: '启动时间', value: formatDateTime(props.collector.startup_time_utc) },
        { label: '待发布队列', value: formatNumber(props.collector.pending_publish_queue || 0) }
      ]
    },
    {
      title: t('tpot.collector.redisStream'),
      desc: props.collector.redis_stream || 'tpot:attacks',
      fullDesc: t('tpot.collector.transportValue', { value: props.collector.transport || 'redis' }),
      status: redisStreamStatus.value,
      icon: 'ri:broadcast-line',
      details: [
        { label: 'Stream', value: props.collector.redis_stream || 'tpot:attacks' },
        { label: '传输方式', value: props.collector.transport || 'redis' },
        { label: '待发布队列', value: formatNumber(props.collector.pending_publish_queue || 0) }
      ]
    },
    {
      title: 'MySQL',
      desc: `${props.collector.database || '-'} / ${props.collector.table || '-'}`,
      status: mysqlWriteStatus.value,
      icon: 'ri:database-line',
      details: [
        { label: '目标表', value: `${props.collector.database || '-'} / ${props.collector.table || '-'}` },
        { label: '写入行数', value: formatNumber(props.collector.rows_written || 0) },
        { label: '最新写入', value: formatDateTime(props.collector.latest_mysql_time) },
        { label: '最近 1 分钟', value: formatNumber(props.collector.rows_last_1m || 0) }
      ]
    }
  ])

  function getFileName(value?: string) {
    if (!value) return '-'
    return value.split(/[\\/]/).pop() || value
  }
</script>

<style scoped lang="scss">
  .pipeline-panel {
    border-radius: 8px;
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .panel-title {
    color: var(--art-gray-900);
    font-size: 16px;
    font-weight: 700;
  }

  .panel-subtitle {
    margin-top: 6px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .pipeline {
    display: flex;
    align-items: stretch;
    gap: 10px;
    overflow-x: auto;
    padding-bottom: 4px;
  }

  .pipeline-step {
    display: flex;
    gap: 12px;
    min-width: 220px;
    min-height: 112px;
    padding: 14px;
    border: 1px solid var(--art-card-border);
    border-radius: 8px;
    text-align: left;
    background: var(--art-main-bg-color);
    cursor: pointer;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }

  .pipeline-step:hover,
  .pipeline-step:focus-visible {
    border-color: var(--el-color-primary-light-5);
    outline: none;
    box-shadow: 0 6px 18px rgb(64 158 255 / 10%);
  }

  .step-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    flex: 0 0 40px;
    border-radius: 8px;
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    font-size: 20px;
  }

  .step-title {
    color: var(--art-gray-900);
    font-weight: 600;
  }

  .step-desc {
    margin: 6px 0 10px;
    color: var(--art-gray-500);
    font-size: 12px;
    word-break: break-all;
  }

  .pipeline-arrow {
    display: flex;
    align-items: center;
    color: var(--art-gray-500);
    font-size: 22px;
  }

  @media screen and (width <= 768px) {
    .panel-header {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>
