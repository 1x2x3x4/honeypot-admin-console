<template>
  <div class="monitor-panel">
    <MetricChartCard
      v-for="chart in charts"
      :key="chart.id"
      :chart="chart"
      :loading="loading"
      height="300px"
    />
  </div>
</template>

<script setup lang="ts">
  import type { TpotMetricChart } from '@/types/tpot'
  import MetricChartCard from './MetricChartCard.vue'

  withDefaults(defineProps<{
    charts: TpotMetricChart[]
    loading?: boolean
  }>(), {
    loading: false
  })
</script>

<style scoped lang="scss">
  .monitor-panel {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
</style>
