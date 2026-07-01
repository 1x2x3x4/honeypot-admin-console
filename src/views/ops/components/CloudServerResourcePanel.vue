<template>
  <ElCard class="resource-panel" shadow="never">
    <template #header>
      <div class="panel-header">
        <div>
          <div class="panel-title">云服务器资源池</div>
          <div class="panel-subtitle">
            展示蜜罐云服务器基础信息、资源使用情况和关键端口状态。
          </div>
        </div>
        <ElTag :type="getResourceStatusType(server.status)" effect="light">
          {{ getResourceStatusText(server.status) }}
        </ElTag>
      </div>
    </template>

    <div class="cloud-resource-grid" v-loading="loading">
      <div class="server-column">
        <ResourceMetricCard
          title="云服务器"
          :value="server.public_ip || '-'"
          :status="server.status"
          icon="ri:server-line"
          :desc="`${server.provider || '-'} / ${server.region || '-'}`"
        />
        <div class="info-list">
          <div v-for="item in serverItems" :key="item.label" class="info-row">
            <span>{{ item.label }}</span>
            <strong>{{ item.value }}</strong>
          </div>
        </div>
        <ElAlert class="server-note" type="info" show-icon :closable="false" :title="server.note" />
      </div>

      <div class="metrics-column">
        <div class="metric-grid">
          <ResourceMetricCard
            title="CPU Usage"
            :value="formatPercent(cpuUsage)"
            icon="ri:cpu-line"
            :percentage="cpuUsage"
            :progressStatus="getUsageProgressStatus(cpuUsage)"
            desc="当前 CPU 使用率"
          />
          <ResourceMetricCard
            title="Memory Usage"
            :value="formatPercent(memoryUsage)"
            icon="ri:ram-2-line"
            :percentage="memoryUsage"
            :progressStatus="getUsageProgressStatus(memoryUsage)"
            desc="当前内存使用率"
          />
          <ResourceMetricCard
            title="Disk Usage"
            :value="formatPercent(diskUsage)"
            icon="ri:hard-drive-2-line"
            :percentage="diskUsage"
            :progressStatus="getUsageProgressStatus(diskUsage)"
            desc="当前磁盘使用率"
          />
        </div>

        <div class="section-head">
          <span>CPU / Memory / Disk 趋势</span>
          <small>最近 1 小时</small>
        </div>
        <ArtLineChart
          height="18rem"
          :loading="loading"
          :data="usageSeries"
          :xAxisData="metricLabels"
          :showAreaColor="false"
          :showAxisLine="false"
          :showLegend="true"
          legendPosition="bottom"
        />
      </div>

      <div class="ports-column">
        <div class="section-head">
          <span>端口 / 服务状态</span>
          <small>后端接口未配置时显示空状态</small>
        </div>
        <ServicePortStatusList :items="ports" />

        <div class="section-head disk-head">
          <span>Disk I/O</span>
          <small>kB/s</small>
        </div>
        <ArtBarChart
          height="12rem"
          :loading="loading"
          :data="diskIoSeries"
          :xAxisData="metricLabels"
          :showAxisLine="false"
          :showLegend="true"
          legendPosition="bottom"
        />
      </div>
    </div>
  </ElCard>
</template>

<script setup lang="ts">
  import ArtBarChart from '@/components/core/charts/art-bar-chart/index.vue'
  import ArtLineChart from '@/components/core/charts/art-line-chart/index.vue'
  import type { BarDataItem, LineDataItem } from '@/types/component/chart'
  import type { ServerMetricItem, ServerStatus, ServicePortStatus } from '@/types/tpot'
  import {
    formatNullable,
    formatPercent,
    getResourceStatusText,
    getResourceStatusType
  } from '@/utils/tpotDisplay'
  import ResourceMetricCard from './ResourceMetricCard.vue'
  import ServicePortStatusList from './ServicePortStatusList.vue'

  const props = withDefaults(defineProps<{
    server: ServerStatus
    metrics: ServerMetricItem[]
    ports: ServicePortStatus[]
    loading?: boolean
  }>(), {
    loading: false
  })

  const latestMetric = computed(() =>
    props.metrics.length ? props.metrics[props.metrics.length - 1] : null
  )

  const cpuUsage = computed(() => props.server.cpu_usage ?? latestMetric.value?.cpu ?? null)
  const memoryUsage = computed(() => props.server.memory_usage ?? latestMetric.value?.memory ?? null)
  const diskUsage = computed(() => props.server.disk_usage ?? latestMetric.value?.disk ?? null)

  const metricLabels = computed(() => props.metrics.map((item) => item.time))

  const usageSeries = computed<LineDataItem[]>(() => [
    {
      name: 'CPU Usage',
      data: props.metrics.map((item) => item.cpu)
    },
    {
      name: 'Memory Usage',
      data: props.metrics.map((item) => item.memory)
    },
    {
      name: 'Disk Usage',
      data: props.metrics.map((item) => item.disk)
    }
  ])

  const diskIoSeries = computed<BarDataItem[]>(() => [
    {
      name: 'Read',
      data: props.metrics.map((item) => item.disk_read || 0),
      barWidth: '34%'
    },
    {
      name: 'Write',
      data: props.metrics.map((item) => item.disk_write || 0),
      barWidth: '34%'
    }
  ])

  const serverItems = computed(() => [
    {
      label: '云厂商',
      value: props.server.provider || '-'
    },
    {
      label: '区域',
      value: props.server.region || '-'
    },
    {
      label: '公网 IP',
      value: props.server.public_ip || '-'
    },
    {
      label: 'SSH 端口',
      value: formatNullable(props.server.ssh_port)
    },
    {
      label: '蜜罐 Web 端口',
      value: formatNullable(props.server.tpot_web_port)
    },
    {
      label: 'Elasticsearch 隧道端口',
      value: formatNullable(props.server.elasticsearch_tunnel_port)
    },
    {
      label: '系统负载',
      value: formatNullable(props.server.load_average)
    },
    {
      label: '运行时间',
      value: formatNullable(props.server.uptime)
    }
  ])

  function getUsageProgressStatus(value: number | null) {
    if (value === null) return undefined
    if (value >= 85) return 'exception'
    if (value >= 70) return 'warning'
    return 'success'
  }
</script>

<style scoped lang="scss">
  .resource-panel {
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

  .cloud-resource-grid {
    display: grid;
    grid-template-columns: minmax(220px, 1fr) minmax(420px, 2fr) minmax(300px, 1fr);
    gap: 16px;
  }

  .server-column,
  .metrics-column,
  .ports-column {
    min-width: 0;
  }

  .metric-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin-bottom: 16px;
  }

  .section-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }

  .section-head span {
    color: var(--art-gray-900);
    font-size: 14px;
    font-weight: 600;
  }

  .section-head small {
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .disk-head {
    margin-top: 16px;
  }

  .info-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 14px;
  }

  .info-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    color: var(--art-gray-600);
    font-size: 13px;
  }

  .info-row strong {
    max-width: 62%;
    color: var(--art-gray-900);
    font-weight: 600;
    text-align: right;
    word-break: break-all;
  }

  .server-note {
    margin-top: 14px;
  }

  @media screen and (width <= 1280px) {
    .cloud-resource-grid {
      grid-template-columns: 1fr;
    }
  }

  @media screen and (width <= 768px) {
    .panel-header,
    .section-head {
      align-items: flex-start;
      flex-direction: column;
    }

    .metric-grid {
      grid-template-columns: 1fr;
    }
  }
</style>
