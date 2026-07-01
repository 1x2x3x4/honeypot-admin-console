<template>
  <ElCard class="delay-panel" shadow="never">
    <template #header>
      <div class="panel-header">
        <div>
          <div class="panel-title">{{ t('tpot.collectorDelay.title') }}</div>
          <div class="panel-subtitle">{{ t('tpot.collectorDelay.subtitle') }}</div>
        </div>
        <ElTag :type="delayTagType" effect="light">{{ delayStatusText }}</ElTag>
      </div>
    </template>

    <div class="delay-grid" v-loading="loading">
      <div class="delay-gauge">
        <ElProgress
          type="dashboard"
          :percentage="delayPercentage"
          :status="delayProgressStatus"
          :stroke-width="12"
        >
          <template #default>
            <div class="gauge-value">{{ collector.ingest_delay_seconds || 0 }}s</div>
            <div class="gauge-label">{{ t('tpot.collectorDelay.ingestDelay') }}</div>
          </template>
        </ElProgress>
      </div>

      <div class="delay-chart">
        <div class="section-head">
          <span>{{ t('tpot.collectorDelay.delayTrend') }}</span>
          <small>{{ t('tpot.common.lastHour') }}</small>
        </div>
        <ArtLineChart
          height="14rem"
          :loading="loading"
          :data="delayTrend.values"
          :xAxisData="delayTrend.labels"
          :showAreaColor="true"
          :showAxisLine="false"
        />
      </div>

      <div class="delay-chart">
        <div class="section-head">
          <span>{{ t('tpot.collectorDelay.writeRate') }}</span>
          <small>{{ t('tpot.collectorDelay.insertedRecordCount') }}</small>
        </div>
        <ArtLineChart
          height="14rem"
          :loading="loading"
          :data="writeTrend.values"
          :xAxisData="writeTrend.labels"
          :showAreaColor="true"
          :showAxisLine="false"
        />
      </div>
    </div>
  </ElCard>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import ArtLineChart from '@/components/core/charts/art-line-chart/index.vue'
  import type { CollectorStatus, OperationTrend } from '@/types/tpot'

  const props = withDefaults(defineProps<{
    collector: CollectorStatus
    delayTrend: OperationTrend
    writeTrend: OperationTrend
    loading?: boolean
  }>(), {
    loading: false
  })
  const { t } = useI18n()

  const delayPercentage = computed(() =>
    Math.min(100, Math.round(((props.collector.ingest_delay_seconds || 0) / 120) * 100))
  )

  const delayProgressStatus = computed(() => {
    if (props.collector.ingest_delay_seconds <= 15) return 'success'
    if (props.collector.ingest_delay_seconds <= 60) return 'warning'
    return 'exception'
  })

  const delayTagType = computed(() => {
    if (props.collector.ingest_delay_seconds <= 15) return 'success'
    if (props.collector.ingest_delay_seconds <= 60) return 'warning'
    return 'danger'
  })

  const delayStatusText = computed(() => {
    if (props.collector.ingest_delay_seconds <= 15) return t('tpot.collectorDelay.normal')
    if (props.collector.ingest_delay_seconds <= 60) return t('tpot.collectorDelay.slight')
    return t('tpot.collectorDelay.abnormal')
  })
</script>

<style scoped lang="scss">
  .delay-panel {
    border-radius: 8px;
  }

  .panel-header,
  .section-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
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

  .delay-grid {
    display: grid;
    grid-template-columns: minmax(260px, 0.9fr) minmax(300px, 1.2fr) minmax(300px, 1.2fr);
    gap: 16px;
  }

  .delay-gauge {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 14px;
    min-width: 0;
  }

  .gauge-value {
    color: var(--art-gray-900);
    font-size: 26px;
    font-weight: 700;
    line-height: 1.2;
  }

  .gauge-label {
    margin-top: 4px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .delay-chart {
    min-width: 0;
  }

  .section-head {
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

  @media screen and (width <= 1200px) {
    .delay-grid {
      grid-template-columns: 1fr;
    }
  }

  @media screen and (width <= 768px) {
    .panel-header,
    .section-head {
      flex-direction: column;
    }

  }
</style>
