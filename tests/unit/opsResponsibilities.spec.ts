// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

describe('ops page responsibilities', () => {
  it('keeps system inventory separate from collector pipeline detail', () => {
    const systemInfo = readFileSync(
      resolve('src/views/ops/system-info/index.vue'),
      'utf8',
    )
    const collectorStatus = readFileSync(
      resolve('src/views/ops/collector-status/index.vue'),
      'utf8',
    )
    const resourceMonitor = readFileSync(
      resolve('src/views/ops/resource-monitor/index.vue'),
      'utf8',
    )
    const recentRecords = readFileSync(
      resolve('src/views/ops/components/CollectorRecentRecords.vue'),
      'utf8',
    )

    expect(systemInfo).toContain('fetchSystemInfo')
    expect(systemInfo).toContain('fetchServicePortStatus')
    expect(systemInfo).not.toContain('CollectorPipelinePanel')
    expect(systemInfo).not.toContain('fetchCollectorRecentRecords')
    expect(systemInfo).toContain('全局健康评分')
    expect(systemInfo).toContain('预期状态')
    expect(systemInfo).toContain('实际监听')
    expect(systemInfo).toContain('ElProgress')
    expect(systemInfo).toContain('copyText(apiAddress)')
    expect(systemInfo).toContain('updatedTimeText')

    expect(collectorStatus).toContain('CollectorPipelinePanel')
    expect(collectorStatus).toContain('fetchCollectorRecentRecords')
    expect(collectorStatus).not.toContain('fetchSystemInfo')
    expect(collectorStatus).toContain('ES 隧道状态')
    expect(collectorStatus).toContain('Collector 进程状态')
    expect(collectorStatus).toContain('SSH 下一步')
    expect(collectorStatus).toContain('truncateMiddle(collector.latest_es_doc_id')
    expect(collectorStatus).toContain('copyText(collector.latest_es_doc_id)')

    expect(resourceMonitor).toContain('updatedTimeText')
    expect(recentRecords).toContain('缺失字段')
    expect(recentRecords).toContain('未标记')
    expect(recentRecords).toContain('正常')
    expect(recentRecords).toContain('truncateMiddle(row.es_doc_id')
  })
})
