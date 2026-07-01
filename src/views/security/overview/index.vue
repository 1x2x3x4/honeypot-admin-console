<template>
  <div class="security-page">
    <ElRow :gutter="16">
      <ElCol v-for="item in metrics" :key="item.label" :xs="24" :sm="12" :lg="6">
        <ElCard class="metric-card" shadow="never">
          <div class="metric-label">{{ item.label }}</div>
          <div class="metric-value">{{ item.value }}</div>
          <div class="metric-desc">{{ item.desc }}</div>
        </ElCard>
      </ElCol>
    </ElRow>

    <ElRow :gutter="16">
      <ElCol :xs="24" :lg="16">
        <ElCard class="chart-card" shadow="never">
          <template #header>
            <div class="card-title">{{ t('tpot.overview.attackTrend') }}</div>
          </template>
          <ArtLineChart
            height="18rem"
            :loading="false"
            :data="trendData"
            :xAxisData="trendLabels"
            :showAreaColor="true"
            :showAxisLine="false"
          />
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :lg="8">
        <ElCard class="chart-card" shadow="never">
          <template #header>
            <div class="card-title">{{ t('tpot.overview.protocolDistribution') }}</div>
          </template>
          <ArtRingChart
            height="18rem"
            :loading="false"
            :data="protocolChartData"
            :showLegend="true"
            legendPosition="bottom"
            :centerText="t('tpot.common.protocol')"
          />
        </ElCard>
      </ElCol>
    </ElRow>

    <ElRow :gutter="16">
      <ElCol :xs="24" :lg="12">
        <ElCard class="chart-card" shadow="never">
          <template #header>
            <div class="card-title">{{ t('tpot.overview.topSourceIps') }}</div>
          </template>
          <ArtBarChart
            height="16rem"
            :loading="false"
            :data="topIpCounts"
            :xAxisData="topIpLabels"
            :showAxisLine="false"
          />
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :lg="12">
        <ElCard class="chart-card" shadow="never">
          <template #header>
            <div class="card-title">{{ t('tpot.overview.topCountries') }}</div>
          </template>
          <ArtBarChart
            height="16rem"
            :loading="false"
            :data="topCountryCounts"
            :xAxisData="topCountryLabels"
            :showAxisLine="false"
          />
        </ElCard>
      </ElCol>
    </ElRow>

    <ElCard class="table-card" shadow="never">
      <template #header>
        <div class="card-title">{{ t('tpot.overview.latestAttacks') }}</div>
      </template>
      <ElTable :data="latestAttacks" height="320">
        <ElTableColumn prop="event_time" :label="t('tpot.common.time')" min-width="170">
          <template #default="{ row }">{{ formatDateTime(row.event_time) }}</template>
        </ElTableColumn>
        <ElTableColumn prop="src_ip" :label="t('tpot.common.sourceIp')" min-width="140" />
        <ElTableColumn prop="src_country" :label="t('tpot.common.country')" min-width="110">
          <template #default="{ row }">
            {{ getDisplayCountry(row.src_country_code, row.src_country) }}
          </template>
        </ElTableColumn>
        <ElTableColumn prop="protocol" :label="t('tpot.common.protocol')" width="100">
          <template #default="{ row }">
            <ElTag effect="plain">{{ row.protocol }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="dest_port" :label="t('tpot.common.port')" width="90" />
        <ElTableColumn prop="honeypot_type" :label="t('tpot.common.honeypot')" min-width="140" />
        <ElTableColumn prop="status" :label="t('tpot.common.status')" width="100">
          <template #default="{ row }">
            <ElTag :type="getStatusTagType(row.status)" effect="light">
              {{ getStatusText(row.status) }}
            </ElTag>
          </template>
        </ElTableColumn>
      </ElTable>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import ArtBarChart from '@/components/core/charts/art-bar-chart/index.vue'
  import ArtLineChart from '@/components/core/charts/art-line-chart/index.vue'
  import ArtRingChart from '@/components/core/charts/art-ring-chart/index.vue'
  import {
    fetchAdminAttackLogs,
    fetchProtocolTotals,
    fetchSecuritySummary,
    fetchTopCountries,
    fetchTopIps
  } from '@/api/tpot'
  import type {
    AdminAttackLogItem,
    ProtocolStatsItem,
    SecuritySummary,
    TopCountryItem,
    TopIpItem
  } from '@/types/tpot'
  import {
    formatDateTime,
    formatNumber,
    getDisplayCountry,
    getStatusTagType,
    getStatusText
  } from '@/utils/tpotDisplay'
  import { useAttackDataSync } from '@/hooks/core/useAttackDataSync'

  defineOptions({ name: 'SecurityOverview' })

  const { t } = useI18n()
  const loading = ref(false)
  const statsRange = 'all' as const
  const summary = ref<SecuritySummary>({
    total_attacks: 0,
    last_minute: 0,
    last_hour: 0,
    last_24h: 0,
    unique_ips: 0,
    unique_countries: 0,
    top_protocol: '-',
    last_attack_time: '',
    latest_event_time: '',
    latest_data_age_seconds: null,
    has_recent_24h_data: false
  })
  const latestAttacks = ref<AdminAttackLogItem[]>([])
  const trendAttacks = ref<AdminAttackLogItem[]>([])
  const topIps = ref<TopIpItem[]>([])
  const topCountries = ref<TopCountryItem[]>([])
  const protocols = ref<ProtocolStatsItem[]>([])
  const TREND_WINDOW_HOURS = 24
  const TREND_BUCKET_COUNT = 12
  const TREND_BUCKET_HOURS = TREND_WINDOW_HOURS / TREND_BUCKET_COUNT

  const metrics = computed(() => [
    {
      label: t('tpot.overview.totalAttacks'),
      value: formatNumber(summary.value.total_attacks),
      desc: t('tpot.overview.topProtocolValue', { protocol: summary.value.top_protocol })
    },
    {
      label: t('tpot.common.lastMinute'),
      value: formatNumber(summary.value.last_minute),
      desc: t('tpot.overview.realtimeCount')
    },
    {
      label: t('tpot.common.lastHour'),
      value: formatNumber(summary.value.last_hour),
      desc: t('tpot.overview.hourlyActivity')
    },
    {
      label: t('tpot.common.last24Hours'),
      value: formatNumber(summary.value.last_24h),
      desc: t('tpot.overview.lastAttackValue', {
        time: formatDateTime(summary.value.last_attack_time)
      })
    },
    {
      label: t('tpot.overview.uniqueSourceIps'),
      value: formatNumber(summary.value.unique_ips),
      desc: t('tpot.overview.uniqueSourceIpsDesc')
    },
    {
      label: t('tpot.overview.uniqueCountries'),
      value: formatNumber(summary.value.unique_countries),
      desc: t('tpot.overview.uniqueCountriesDesc')
    },
    {
      label: t('tpot.overview.topSourceIpMetric'),
      value: topIps.value[0]?.src_ip || '-',
      desc: topIps.value[0]
        ? t('tpot.common.times', { count: formatNumber(topIps.value[0].count) })
        : t('tpot.common.noData')
    },
    {
      label: t('tpot.overview.topCountryMetric'),
      value: getDisplayCountry(topCountries.value[0]?.country_code, topCountries.value[0]?.country),
      desc: topCountries.value[0]
        ? t('tpot.common.times', { count: formatNumber(topCountries.value[0].count) })
        : t('tpot.common.noData')
    }
  ])

  const trendLabels = computed(() =>
    Array.from({ length: TREND_BUCKET_COUNT }, (_, index) => {
      const hoursAgo = TREND_WINDOW_HOURS - index * TREND_BUCKET_HOURS
      return `-${Math.round(hoursAgo)}h`
    })
  )
  const trendData = computed(() =>
    Array.from({ length: TREND_BUCKET_COUNT }, (_, index) => {
      const start = Date.now() - (TREND_WINDOW_HOURS - index * TREND_BUCKET_HOURS) * 60 * 60_000
      const end = start + TREND_BUCKET_HOURS * 60 * 60_000
      return trendAttacks.value.filter((attack) => {
        const time = Date.parse(attack.event_time)
        return time >= start && time < end
      }).length
    })
  )

  const protocolChartData = computed(() => {
    const topItems = protocols.value.slice(0, 6)
    const otherCount = protocols.value
      .slice(6)
      .reduce((total, item) => total + item.count, 0)
    const items = topItems.map((item) => ({
      name: item.protocol,
      value: item.count
    }))
    if (otherCount > 0) {
      items.push({
        name: t('tpot.overview.otherProtocol'),
        value: otherCount
      })
    }
    return items
  })
  const topIpLabels = computed(() => topIps.value.slice(0, 8).map((item) => item.src_ip))
  const topIpCounts = computed(() => topIps.value.slice(0, 8).map((item) => item.count))
  const topCountryLabels = computed(() =>
    topCountries.value
      .slice(0, 8)
      .map((item) => getDisplayCountry(item.country_code, item.country))
  )
  const topCountryCounts = computed(() => topCountries.value.slice(0, 8).map((item) => item.count))
  async function loadData() {
    loading.value = true
    try {
      const [summaryData, attackLogData, ipData, countryData, protocolData] = await Promise.all([
        fetchSecuritySummary(),
        fetchAdminAttackLogs({
          page: 1,
          page_size: 1000,
          range: '24h',
          sort: 'event_time_desc'
        }).catch(() => {
          return {
            items: [] as AdminAttackLogItem[],
            total: 0,
            page: 1,
            page_size: 1000,
            range: '24h'
          }
        }),
        fetchTopIps(10, statsRange),
        fetchTopCountries(10, statsRange),
        fetchProtocolTotals(statsRange)
      ])

      summary.value = summaryData
      trendAttacks.value = attackLogData.items
      latestAttacks.value = attackLogData.items.slice(0, 12)
      topIps.value = ipData
      topCountries.value = countryData
      protocols.value = protocolData
    } finally {
      loading.value = false
    }
  }

  onMounted(loadData)
  useAttackDataSync(loadData)
</script>

<style scoped lang="scss">
  .security-page {
    .el-row {
      margin-bottom: 16px;
    }
  }

  .metric-card,
  .chart-card,
  .table-card {
    margin-bottom: 16px;
    border-radius: 10px;
  }

  .metric-label {
    color: var(--art-gray-600);
    font-size: 13px;
  }

  .metric-value {
    margin-top: 10px;
    color: var(--art-gray-900);
    font-size: 28px;
    font-weight: 700;
    line-height: 1.2;
    word-break: break-all;
  }

  .metric-desc {
    margin-top: 8px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .card-title {
    color: var(--art-gray-900);
    font-size: 15px;
    font-weight: 600;
  }
</style>
