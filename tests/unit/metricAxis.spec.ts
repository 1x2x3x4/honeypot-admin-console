import { describe, expect, it } from 'vitest'
import { getMetricAxisLayout } from '@/views/ops/resource-monitor/utils/metricAxis'
import type { TpotMetricChart } from '@/types/tpot'

describe('metric axis layout', () => {
  it('splits MySQL large counters and small rates onto two y axes', () => {
    const chart: TpotMetricChart = {
      id: 'mysql-rows',
      title: 'MySQL Rows',
      unit: 'rows',
      series: [
        { key: 'total_rows', name: 'Total Rows', unit: 'rows' },
        { key: 'rows_per_minute', name: 'Rows Per Minute', unit: 'rows' }
      ],
      data: [
        { time: '10:00', total_rows: 18000, rows_per_minute: 0 },
        { time: '10:01', total_rows: 18050, rows_per_minute: 20 }
      ]
    }

    const layout = getMetricAxisLayout(chart)

    expect(layout.dualAxis).toBe(true)
    expect(layout.seriesAxisIndex.total_rows).toBe(1)
    expect(layout.seriesAxisIndex.rows_per_minute).toBe(0)
    expect(layout.leftName).toContain('Rows Per Minute')
    expect(layout.rightName).toContain('Total Rows')
  })

  it('keeps similar resource usage series on one y axis', () => {
    const chart: TpotMetricChart = {
      id: 'server-usage',
      title: 'Server Usage',
      unit: '%',
      series: [
        { key: 'cpu', name: 'CPU', unit: '%' },
        { key: 'memory', name: 'Memory', unit: '%' },
        { key: 'disk', name: 'Disk', unit: '%' }
      ],
      data: [
        { time: '10:00', cpu: 22, memory: 79, disk: 64 },
        { time: '10:01', cpu: 35, memory: 80, disk: 64 }
      ]
    }

    const layout = getMetricAxisLayout(chart)

    expect(layout.dualAxis).toBe(false)
    expect(layout.seriesAxisIndex.cpu).toBe(0)
    expect(layout.seriesAxisIndex.memory).toBe(0)
    expect(layout.seriesAxisIndex.disk).toBe(0)
  })
})
