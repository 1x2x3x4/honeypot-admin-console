<template>
  <ElCard class="monitor-toolbar" shadow="never">
    <div class="toolbar-row">
      <div class="toolbar-group range-group">
        <span class="toolbar-label">{{ t('tpot.monitorToolbar.range') }}</span>
        <ElRadioGroup :model-value="range" size="small" @update:model-value="onRangeChange">
          <ElRadioButton v-for="item in rangeOptions" :key="item.value" :label="item.value">
            {{ item.label }}
          </ElRadioButton>
        </ElRadioGroup>
      </div>

      <div v-if="range === 'custom'" class="toolbar-group custom-range-group">
        <span class="toolbar-label">{{ t('tpot.monitorToolbar.customRange') }}</span>
        <ElDatePicker
          class="custom-range-picker"
          :model-value="customRange"
          type="datetimerange"
          :start-placeholder="t('tpot.monitorToolbar.startTime')"
          :end-placeholder="t('tpot.monitorToolbar.endTime')"
          :range-separator="t('tpot.monitorToolbar.to')"
          :disabled-date="disableFutureDate"
          size="small"
          @update:model-value="onCustomRangeChange"
        />
      </div>

      <div class="toolbar-actions">
        <div class="toolbar-group">
          <span class="toolbar-label">{{ t('tpot.monitorToolbar.interval') }}</span>
          <ElSelect
            class="toolbar-select"
            :model-value="interval"
            size="small"
            @update:model-value="onIntervalChange"
          >
            <ElOption v-for="item in intervalOptions" :key="item.value" :label="item.label" :value="item.value" />
          </ElSelect>
        </div>

        <div class="toolbar-group">
          <span class="toolbar-label">{{ t('tpot.monitorToolbar.autoRefresh') }}</span>
          <ElSelect
            class="toolbar-select"
            :model-value="refreshInterval"
            size="small"
            @update:model-value="onRefreshIntervalChange"
          >
            <ElOption v-for="item in refreshOptions" :key="item.value" :label="item.label" :value="item.value" />
          </ElSelect>
        </div>

        <ElButton type="primary" size="small" :loading="loading" @click="$emit('refresh')">
          {{ t('tpot.common.refresh') }}
        </ElButton>
      </div>
    </div>
  </ElCard>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import type { TpotMonitorRange } from '@/types/tpot'

  defineProps<{
    range: TpotMonitorRange
    interval: string
    refreshInterval: string
    customRange: [Date, Date] | null
    loading?: boolean
  }>()

  const emit = defineEmits<{
    (event: 'update:range', value: TpotMonitorRange): void
    (event: 'update:interval', value: string): void
    (event: 'update:refreshInterval', value: string): void
    (event: 'update:customRange', value: [Date, Date] | null): void
    (event: 'refresh'): void
  }>()
  const { t } = useI18n()

  const rangeOptions = computed<Array<{ label: string; value: TpotMonitorRange }>>(() => [
    { label: t('tpot.monitorToolbar.oneHour'), value: '1h' },
    { label: t('tpot.monitorToolbar.threeHours'), value: '3h' },
    { label: t('tpot.monitorToolbar.sixHours'), value: '6h' },
    { label: t('tpot.monitorToolbar.twelveHours'), value: '12h' },
    { label: t('tpot.monitorToolbar.oneDay'), value: '1d' },
    { label: t('tpot.monitorToolbar.threeDays'), value: '3d' },
    { label: t('tpot.monitorToolbar.sevenDays'), value: '7d' },
    { label: t('tpot.monitorToolbar.fourteenDays'), value: '14d' },
    { label: t('tpot.monitorToolbar.custom'), value: 'custom' }
  ])

  const intervalOptions = computed(() => [
    { label: t('tpot.monitorToolbar.everyMinute'), value: '1m' },
    { label: t('tpot.monitorToolbar.everyFiveMinutes'), value: '5m' },
    { label: t('tpot.monitorToolbar.everyHour'), value: '1h' }
  ])

  const refreshOptions = computed(() => [
    { label: t('tpot.monitorToolbar.off'), value: 'off' },
    { label: t('tpot.monitorToolbar.thirtySeconds'), value: '30s' },
    { label: t('tpot.common.oneMinute'), value: '1m' },
    { label: t('tpot.collector.fiveMinutes'), value: '5m' }
  ])

  function onRangeChange(value: string | number | boolean | undefined) {
    emit('update:range', String(value || '1h') as TpotMonitorRange)
  }

  function onIntervalChange(value: string | number | boolean | undefined) {
    emit('update:interval', String(value || '1m'))
  }

  function onRefreshIntervalChange(value: string | number | boolean | undefined) {
    emit('update:refreshInterval', String(value || 'off'))
  }

  function onCustomRangeChange(value: unknown) {
    if (!Array.isArray(value) || value.length !== 2) {
      emit('update:customRange', null)
      return
    }

    const [start, end] = value.map((item) => (item instanceof Date ? item : new Date(String(item))))
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      emit('update:customRange', null)
      return
    }

    emit('update:customRange', start <= end ? [start, end] : [end, start])
  }

  function disableFutureDate(date: Date) {
    return date.getTime() > Date.now()
  }
</script>

<style scoped lang="scss">
  .monitor-toolbar {
    position: sticky;
    top: 8px;
    z-index: 8;
    border-radius: 8px;

    :deep(.el-card__body) {
      padding: 10px 12px;
    }
  }

  .toolbar-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    min-width: 0;
  }

  .toolbar-group,
  .toolbar-actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .range-group {
    flex: 1 1 auto;
    min-width: 0;

    :deep(.el-radio-group) {
      flex-wrap: nowrap;
      max-width: 100%;
      overflow-x: auto;
      white-space: nowrap;
    }
  }

  .toolbar-label {
    flex: 0 0 auto;
    color: var(--art-gray-600);
    font-size: 13px;
  }

  .toolbar-select {
    width: 112px;
  }

  .custom-range-group {
    flex: 0 1 420px;
    min-width: 280px;
  }

  .custom-range-picker {
    width: 340px;
    max-width: 100%;
  }

  @media screen and (width <= 900px) {
    .toolbar-row {
      align-items: flex-start;
      flex-direction: column;
    }

    .toolbar-actions {
      flex-wrap: wrap;
    }

    .custom-range-group {
      flex: 1 1 auto;
      width: 100%;
      min-width: 0;
    }
  }
</style>
