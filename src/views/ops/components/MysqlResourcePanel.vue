<template>
  <ElCard class="resource-panel" shadow="never">
    <template #header>
      <div class="panel-header">
        <div>
          <div class="panel-title">MySQL 数据库资源池</div>
          <div class="panel-subtitle">
            展示 tpot_db.tpot_attack_data 的连接状态、写入趋势和数据表状态。
          </div>
        </div>
        <ElTag :type="getResourceStatusType(status.status)" effect="light">
          {{ getResourceStatusText(status.status) }}
        </ElTag>
      </div>
    </template>

    <div class="mysql-resource-grid" v-loading="loading">
      <div class="summary-column">
        <ResourceMetricCard
          title="连接状态"
          :value="getResourceStatusText(status.status)"
          :status="status.status"
          icon="ri:database-line"
          :desc="`${status.database || '-'} / ${status.table || '-'}`"
        />
        <div class="info-list">
          <div v-for="item in summaryItems" :key="item.label" class="info-row">
            <span>{{ item.label }}</span>
            <strong>{{ item.value }}</strong>
          </div>
        </div>
      </div>

      <div class="chart-column">
        <div class="section-head">
          <span>MySQL 写入趋势</span>
          <small>最近 24 小时，每 30 分钟</small>
        </div>
        <ArtLineChart
          height="20rem"
          :loading="loading"
          :data="trendRows"
          :xAxisData="trendLabels"
          :showAreaColor="true"
          :showAxisLine="false"
        />
        <div class="write-metrics">
          <ResourceMetricCard
            title="最近 5 分钟"
            :value="formatNumber(status.last_5m_rows)"
            desc="短周期写入量"
            icon="ri:time-line"
          />
          <ResourceMetricCard
            title="最近 1 小时"
            :value="formatNumber(status.last_1h_rows)"
            desc="小时级写入量"
            icon="ri:pulse-line"
          />
          <ResourceMetricCard
            title="最近 24 小时"
            :value="formatNumber(status.last_24h_rows)"
            desc="日内写入量"
            icon="ri:bar-chart-box-line"
          />
        </div>
      </div>

      <div class="table-column">
        <div class="section-head">
          <span>表状态 / 指标</span>
          <small>当前阶段只读展示</small>
        </div>
        <ElTable :data="status.table_status" size="small" height="226">
          <ElTableColumn prop="name" label="表名" min-width="150" show-overflow-tooltip />
          <ElTableColumn prop="rows" label="行数" width="92">
            <template #default="{ row }">{{ formatNumber(row.rows) }}</template>
          </ElTableColumn>
          <ElTableColumn prop="engine" label="引擎" width="88" />
        </ElTable>
        <div class="info-list compact">
          <div class="info-row">
            <span>最新 event_time</span>
            <strong>{{ formatDateTime(status.latest_event_time) }}</strong>
          </div>
          <div class="info-row">
            <span>最新 created_at</span>
            <strong>{{ formatDateTime(status.latest_created_at) }}</strong>
          </div>
          <div class="info-row" v-for="table in status.table_status" :key="`${table.name}-size`">
            <span>数据 / 索引</span>
            <strong>{{ table.data_size || '-' }} / {{ table.index_size || '-' }}</strong>
          </div>
        </div>
      </div>
    </div>
  </ElCard>
</template>

<script setup lang="ts">
  import ArtLineChart from '@/components/core/charts/art-line-chart/index.vue'
  import type { MysqlStatus, MysqlWriteTrendItem } from '@/types/tpot'
  import {
    formatDateTime,
    formatNumber,
    getResourceStatusText,
    getResourceStatusType
  } from '@/utils/tpotDisplay'
  import ResourceMetricCard from './ResourceMetricCard.vue'

  const props = withDefaults(defineProps<{
    status: MysqlStatus
    trend: MysqlWriteTrendItem[]
    loading?: boolean
  }>(), {
    loading: false
  })

  const trendLabels = computed(() => props.trend.map((item) => item.time))
  const trendRows = computed(() => props.trend.map((item) => item.rows))

  const summaryItems = computed(() => [
    {
      label: '数据库名',
      value: props.status.database || '-'
    },
    {
      label: '数据表',
      value: props.status.table || '-'
    },
    {
      label: '总记录数',
      value: formatNumber(props.status.total_rows)
    },
    {
      label: '最近 5 分钟写入',
      value: formatNumber(props.status.last_5m_rows)
    },
    {
      label: '最近 1 小时写入',
      value: formatNumber(props.status.last_1h_rows)
    },
    {
      label: '最近 24 小时写入',
      value: formatNumber(props.status.last_24h_rows)
    }
  ])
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

  .mysql-resource-grid {
    display: grid;
    grid-template-columns: minmax(220px, 1fr) minmax(360px, 2fr) minmax(260px, 1fr);
    gap: 16px;
  }

  .summary-column,
  .chart-column,
  .table-column {
    min-width: 0;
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

  .info-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 14px;
  }

  .info-list.compact {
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

  .write-metrics {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin-top: 14px;
  }

  @media screen and (width <= 1200px) {
    .mysql-resource-grid {
      grid-template-columns: 1fr;
    }
  }

  @media screen and (width <= 768px) {
    .panel-header,
    .section-head {
      align-items: flex-start;
      flex-direction: column;
    }

    .write-metrics {
      grid-template-columns: 1fr;
    }
  }
</style>
