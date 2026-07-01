import type { TpotMetricChart } from '@/types/tpot'

export interface MetricAxisLayout {
  dualAxis: boolean
  leftName: string
  rightName: string
  seriesAxisIndex: Record<string, number>
}

function seriesMax(chart: TpotMetricChart, key: string) {
  return chart.data.reduce((max, point) => {
    const value = Number(point[key] ?? 0)
    return Number.isFinite(value) ? Math.max(max, Math.abs(value)) : max
  }, 0)
}

function axisName(names: string[], fallback: string) {
  return names.length ? names.slice(0, 2).join(' / ') : fallback
}

export function getMetricAxisLayout(chart: TpotMetricChart): MetricAxisLayout {
  const fallbackName = chart.unit || ''
  const singleAxis = {
    dualAxis: false,
    leftName: fallbackName,
    rightName: '',
    seriesAxisIndex: Object.fromEntries(chart.series.map((series) => [series.key, 0]))
  }

  if (chart.series.length < 2 || chart.data.length === 0) return singleAxis

  const magnitudes = chart.series.map((series) => ({
    key: series.key,
    name: series.name,
    max: seriesMax(chart, series.key)
  }))
  const largest = Math.max(...magnitudes.map((item) => item.max), 0)
  const smallestPositive = Math.min(
    ...magnitudes.map((item) => item.max).filter((value) => value > 0),
    Number.POSITIVE_INFINITY
  )
  const shouldSplit =
    largest >= 100 &&
    (smallestPositive === Number.POSITIVE_INFINITY || largest / Math.max(smallestPositive, 1) >= 20)

  if (!shouldSplit) return singleAxis

  const highThreshold = largest / 20
  const highSeries = magnitudes.filter((item) => item.max >= highThreshold)
  const lowSeries = magnitudes.filter((item) => item.max < highThreshold)
  if (!highSeries.length || !lowSeries.length) return singleAxis

  return {
    dualAxis: true,
    leftName: axisName(lowSeries.map((item) => item.name), fallbackName),
    rightName: axisName(highSeries.map((item) => item.name), fallbackName),
    seriesAxisIndex: Object.fromEntries([
      ...lowSeries.map((series) => [series.key, 0]),
      ...highSeries.map((series) => [series.key, 1])
    ])
  }
}
