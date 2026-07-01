<template>
  <ElCard class="metric-chart-card" shadow="never" v-loading="loading">
    <template #header>
      <div class="chart-header">
        <div>
          <div class="chart-title">{{ chart.title }}</div>
          <div v-if="summaryText" class="chart-summary">{{ summaryText }}</div>
          <div v-if="cpuAnomalyText" class="chart-insight">{{ cpuAnomalyText }}</div>
        </div>
        <ElTag effect="plain">{{ chart.unit }}</ElTag>
      </div>
    </template>

    <ElEmpty v-if="isEmpty" class="empty-chart" :description="t('tpot.resourceMonitor.empty')" :image-size="80" />
    <div v-else ref="chartRef" class="metric-chart" :style="{ height }"></div>
  </ElCard>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import { echarts, graphic, type EChartsOption } from '@/plugins/echarts'
  import type { TpotMetricChart } from '@/types/tpot'
  import { getMetricAxisLayout } from '../utils/metricAxis'

  const props = withDefaults(defineProps<{
    chart: TpotMetricChart
    loading?: boolean
    height?: string
    area?: boolean
  }>(), {
    loading: false,
    height: '300px',
    area: true
  })
  const { t } = useI18n()

  const fallbackColors = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399', '#8e7cc3']
  const CPU_THRESHOLD = 90
  const chartRef = ref<HTMLDivElement>()
  let chartInstance: ReturnType<typeof echarts.init> | null = null

  const isEmpty = computed(() => !props.chart.series.length || !props.chart.data.length)
  const cpuSeries = computed(() =>
    props.chart.series.find((series) =>
      `${series.key} ${series.name}`.toLowerCase().includes('cpu')
    )
  )

  const cpuValues = computed(() => {
    const series = cpuSeries.value
    if (!series) return []
    return props.chart.data
      .map((point, index) => ({
        index,
        time: String(point.time),
        value: Number(point[series.key] ?? 0)
      }))
      .filter((point) => Number.isFinite(point.value))
  })

  const cpuAnomalyText = computed(() => {
    if (!cpuValues.value.length) return ''
    const sorted = cpuValues.value.map((point) => point.value).sort((a, b) => a - b)
    const p95Index = Math.max(0, Math.ceil(sorted.length * 0.95) - 1)
    const p95 = sorted[p95Index] ?? 0
    let currentRun = 0
    let longestRun = 0
    cpuValues.value.forEach((point) => {
      if (point.value >= CPU_THRESHOLD) {
        currentRun += 1
        longestRun = Math.max(longestRun, currentRun)
      } else {
        currentRun = 0
      }
    })
    const breached = longestRun > 0 ? '是' : '否'
    return `CPU P95 ${formatValue(p95, '%')} / 最长超阈 ${longestRun} 个采样点 / 超过 ${CPU_THRESHOLD}%: ${breached}`
  })

  const summaryText = computed(() => {
    if (isEmpty.value) return ''
    const parts = props.chart.series.slice(0, 3).map((series) => {
      const values = props.chart.data
        .map((point) => Number(point[series.key] ?? 0))
        .filter((value) => !Number.isNaN(value))
      if (!values.length) return ''
      const latest = values.at(-1) ?? 0
      const max = Math.max(...values)
      const avg = values.reduce((sum, value) => sum + value, 0) / values.length
      return t('tpot.resourceMonitor.seriesSummary', {
        name: series.name,
        latest: formatValue(latest, series.unit || props.chart.unit),
        avg: formatValue(avg, series.unit || props.chart.unit),
        max: formatValue(max, series.unit || props.chart.unit)
      })
    }).filter(Boolean)
    return parts.join('；')
  })

  function getSeriesColor(index: number) {
    return props.chart.series[index]?.color || fallbackColors[index % fallbackColors.length]
  }

  function getSeriesUnit(seriesName: string) {
    return props.chart.series.find((item) => item.name === seriesName)?.unit || props.chart.unit
  }

  function formatValue(value: unknown, unit: string) {
    const numericValue = Number(value)
    if (Number.isNaN(numericValue)) return `${value ?? '-'} ${unit}`.trim()
    return `${Number.isInteger(numericValue) ? numericValue : numericValue.toFixed(1)} ${unit}`.trim()
  }

  function buildOptions(): EChartsOption {
    const xAxisData = props.chart.data.map((item) => String(item.time))
    const axisLayout = getMetricAxisLayout(props.chart)

    return {
      color: props.chart.series.map((_, index) => getSeriesColor(index)),
      grid: {
        top: 24,
        right: axisLayout.dualAxis ? 64 : 28,
        bottom: 64,
        left: 48
      },
      legend: {
        bottom: 8,
        left: 'center',
        type: 'scroll',
        itemWidth: 10,
        itemHeight: 10,
        textStyle: {
          color: '#909399',
          fontSize: 12
        }
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: {
          type: 'line'
        },
        formatter(params: any) {
          const items = Array.isArray(params) ? params : [params]
          const time = items[0]?.axisValue || ''
          const lines = items.map((item: any) => {
            const unit = getSeriesUnit(item.seriesName)
            return `${item.marker}${item.seriesName}: ${formatValue(item.value, unit)}`
          })
          return [time, ...lines].join('<br/>')
        }
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: xAxisData,
        axisLine: {
          lineStyle: {
            color: '#dcdfe6'
          }
        },
        axisTick: {
          show: false
        },
        axisLabel: {
          color: '#909399',
          fontSize: 11
        }
      },
      yAxis: axisLayout.dualAxis
        ? [
            {
              type: 'value',
              name: axisLayout.leftName,
              nameTextStyle: {
                color: '#909399',
                fontSize: 11,
                padding: [0, 0, 0, 4]
              },
              axisLabel: {
                color: '#909399',
                fontSize: 11
              },
              splitLine: {
                lineStyle: {
                  type: 'dashed',
                  color: '#e4e7ed'
                }
              }
            },
            {
              type: 'value',
              name: axisLayout.rightName,
              nameTextStyle: {
                color: '#909399',
                fontSize: 11,
                padding: [0, 4, 0, 0]
              },
              axisLabel: {
                color: '#909399',
                fontSize: 11
              },
              splitLine: {
                show: false
              }
            }
          ]
        : {
            type: 'value',
            name: props.chart.unit,
            nameTextStyle: {
              color: '#909399',
              fontSize: 11,
              padding: [0, 0, 0, 4]
            },
            axisLabel: {
              color: '#909399',
              fontSize: 11
            },
            splitLine: {
              lineStyle: {
                type: 'dashed',
                color: '#e4e7ed'
              }
            }
          },
      series: props.chart.series.map((item, index) => {
        const color = getSeriesColor(index)
        const isCpu = item.key === cpuSeries.value?.key
        const anomalyPoints = isCpu
          ? props.chart.data
              .map((point, pointIndex) => ({
                name: 'CPU 异常',
                coord: [String(point.time || pointIndex), Number(point[item.key] ?? 0)],
                value: Number(point[item.key] ?? 0)
              }))
              .filter((point) => Number.isFinite(point.value) && point.value >= CPU_THRESHOLD)
          : []
        return {
          name: item.name,
          type: 'line',
          yAxisIndex: axisLayout.seriesAxisIndex[item.key] || 0,
          smooth: true,
          showSymbol: false,
          symbolSize: 6,
          lineStyle: {
            width: 2,
            color
          },
          areaStyle: props.area
            ? {
                color: new graphic.LinearGradient(0, 0, 0, 1, [
                  { offset: 0, color: `${color}33` },
                  { offset: 1, color: `${color}05` }
                ])
              }
            : undefined,
          emphasis: {
            focus: 'series'
          },
          markLine: isCpu
            ? {
                symbol: 'none',
                silent: true,
                label: {
                  formatter: `${CPU_THRESHOLD}% 阈值`,
                  color: '#f56c6c'
                },
                lineStyle: {
                  color: '#f56c6c',
                  type: 'dashed',
                  width: 1
                },
                data: [{ yAxis: CPU_THRESHOLD }]
              }
            : undefined,
          markPoint: anomalyPoints.length
            ? {
                symbol: 'circle',
                symbolSize: 8,
                itemStyle: {
                  color: '#f56c6c'
                },
                label: {
                  show: false
                },
                data: anomalyPoints
              }
            : undefined,
          data: props.chart.data.map((point) => Number(point[item.key] ?? 0))
        }
      })
    }
  }

  function disposeChart() {
    if (!chartInstance) return
    chartInstance.dispose()
    chartInstance = null
  }

  function renderChart() {
    if (isEmpty.value || !chartRef.value) {
      disposeChart()
      return
    }

    if (!chartInstance) {
      chartInstance = echarts.init(chartRef.value)
    }

    chartInstance.setOption(buildOptions(), true)
  }

  function handleResize() {
    chartInstance?.resize()
  }

  watch(
    () => props.chart,
    () => nextTick(renderChart),
    { deep: true }
  )

  watch(
    () => props.loading,
    (loading) => {
      if (!loading) nextTick(renderChart)
    }
  )

  onMounted(() => {
    window.addEventListener('resize', handleResize)
    nextTick(renderChart)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', handleResize)
    disposeChart()
  })
</script>

<style scoped lang="scss">
  .metric-chart-card {
    border-radius: 8px;
  }

  .chart-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .chart-title {
    color: var(--art-gray-900);
    font-size: 15px;
    font-weight: 700;
  }

  .chart-summary,
  .chart-insight {
    max-width: min(1100px, 70vw);
    margin-top: 6px;
    overflow: hidden;
    color: var(--art-gray-500);
    font-size: 12px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chart-insight {
    color: var(--el-color-warning);
  }

  .metric-chart {
    width: 100%;
  }

  .empty-chart {
    min-height: 260px;
  }
</style>
