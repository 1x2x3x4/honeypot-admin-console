<template>
  <div class="source-ip-page">
    <div class="range-toolbar">
      <ElRadioGroup v-model="statsRange" size="small" @change="loadData">
        <ElRadioButton v-for="item in rangeOptions" :key="item.value" :label="item.value">
          {{ item.label }}
        </ElRadioButton>
      </ElRadioGroup>
      <ElText v-if="recentWindowEmpty" type="warning">
        {{ t('tpot.common.recentEmpty') }}
      </ElText>
    </div>

    <ElRow :gutter="16">
      <ElCol :xs="24" :lg="8">
        <ElCard class="summary-card" shadow="never" v-loading="loading">
          <div class="label">{{ t('tpot.sourceIps.topSourceIp') }}</div>
          <div class="value">{{ topIp?.src_ip || '-' }}</div>
          <div class="desc">
            {{ topIp ? t('tpot.common.attackTimes', { count: formatNumber(topIp.count) }) : t('tpot.common.noData') }}
          </div>
          <ElButton v-if="topIp" class="card-action" size="small" type="primary" link @click="goAttackLogs({ src_ip: topIp.src_ip })">
            查看日志
          </ElButton>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :lg="8">
        <ElCard class="summary-card" shadow="never" v-loading="loading">
          <div class="label">{{ t('tpot.common.relatedProtocols') }}</div>
          <div class="value muted">{{ joinList(topIpProtocols) }}</div>
          <div class="desc">{{ t('tpot.sourceIps.last24HoursStats') }}</div>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :lg="8">
        <ElCard class="summary-card" shadow="never" v-loading="loading">
          <div class="label">{{ t('tpot.common.relatedPorts') }}</div>
          <div class="value muted">{{ joinList(topIpPorts) }}</div>
          <div class="desc">{{ t('tpot.sourceIps.uniqueTargetPorts') }}</div>
        </ElCard>
      </ElCol>
    </ElRow>

    <ElCard class="chart-card" shadow="never">
      <template #header>
        <div class="card-title">{{ t('tpot.sourceIps.ranking') }}</div>
      </template>
      <ArtBarChart
        height="18rem"
        :loading="loading"
        :data="chartCounts"
        :xAxisData="labels"
        :showAxisLine="false"
      />
    </ElCard>

    <ElCard class="art-table-card" shadow="never">
      <ArtTableHeader :loading="loading" layout="refresh,size,fullscreen,settings" @refresh="loadData">
        <template #left>
          <ElText>{{ t('tpot.sourceIps.topCount', { count: rows.length }) }}</ElText>
        </template>
      </ArtTableHeader>
      <ElTable :data="rows" height="100%" v-loading="loading">
        <ElTableColumn type="index" :label="t('tpot.common.rank')" width="70" />
        <ElTableColumn prop="src_ip" :label="t('tpot.common.sourceIp')" min-width="150" fixed />
        <ElTableColumn prop="count" :label="t('tpot.common.attackCount')" width="110" sortable />
        <ElTableColumn prop="country" :label="t('tpot.common.country')" min-width="130">
          <template #default="{ row }">
            <span class="country-cell">
              <span v-if="getCountryFlag('', row.country)" class="country-flag">
                {{ getCountryFlag('', row.country) }}
              </span>
              {{ getDisplayCountryByName(row.country) }}
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="city" :label="t('tpot.common.city')" min-width="110">
          <template #default="{ row }"><MissingValue :value="row.city" /></template>
        </ElTableColumn>
        <ElTableColumn prop="asn" label="ASN" min-width="110">
          <template #default="{ row }"><MissingValue :value="row.asn" /></template>
        </ElTableColumn>
        <ElTableColumn prop="as_org" :label="t('tpot.common.asOrg')" min-width="220" show-overflow-tooltip>
          <template #default="{ row }"><MissingValue :value="row.as_org" /></template>
        </ElTableColumn>
        <ElTableColumn :label="t('tpot.common.relatedProtocols')" min-width="170">
          <template #default="{ row }">
            <ElSpace wrap>
              <ElTag v-for="item in getRelatedProtocols(row)" :key="item" effect="plain">{{ item }}</ElTag>
              <span v-if="!getRelatedProtocols(row).length" class="missing-cell">待富化</span>
            </ElSpace>
          </template>
        </ElTableColumn>
        <ElTableColumn :label="t('tpot.common.relatedPorts')" min-width="150">
          <template #default="{ row }">{{ joinList(getRelatedPorts(row)) }}</template>
        </ElTableColumn>
        <ElTableColumn :label="t('tpot.sourceIps.relatedCredentials')" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">{{ joinList(row.credentials) }}</template>
        </ElTableColumn>
        <ElTableColumn prop="first_seen" :label="t('tpot.sourceIps.firstSeen')" min-width="170">
          <template #default="{ row }">{{ formatDateTime(row.first_seen) }}</template>
        </ElTableColumn>
        <ElTableColumn prop="last_seen" :label="t('tpot.common.lastSeen')" min-width="170">
          <template #default="{ row }">{{ formatDateTime(row.last_seen) }}</template>
        </ElTableColumn>
        <ElTableColumn label="日志" width="96" fixed="right" align="center">
          <template #default="{ row }">
            <ElButton size="small" type="primary" link @click="goAttackLogs({ src_ip: row.src_ip })">
              查看
            </ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import ArtBarChart from '@/components/core/charts/art-bar-chart/index.vue'
  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import { fetchAdminAttackLogs, fetchTopIps } from '@/api/tpot'
  import type { AdminAttackLogItem, TopIpItem, TpotStatsRange } from '@/types/tpot'
  import {
    formatDateTime,
    formatNumber,
    getCountryFlag,
    getDisplayCountryByName,
    joinList
  } from '@/utils/tpotDisplay'

  defineOptions({ name: 'SourceIps' })

  const { t } = useI18n()
  const router = useRouter()
  const loading = ref(false)
  const statsRange = ref<TpotStatsRange>('24h')
  const rangeOptions = computed<Array<{ label: string; value: TpotStatsRange }>>(() => [
    { label: t('tpot.common.last24Hours'), value: '24h' },
    { label: t('tpot.common.all'), value: 'all' }
  ])
  const rows = ref<TopIpItem[]>([])
  const recentAttacks = ref<AdminAttackLogItem[]>([])
  const topIp = computed(() => rows.value[0])
  const labels = computed(() => rows.value.map((item) => item.src_ip))
  const counts = computed(() => rows.value.map((item) => item.count))
  const chartCounts = computed(() => getReadableCounts(counts.value))
  const recentWindowEmpty = computed(() => !loading.value && statsRange.value === '24h' && rows.value.length === 0)
  const attackAggregates = computed(() => {
    const map = new Map<string, { protocols: Set<string>; ports: Set<number> }>()
    recentAttacks.value.forEach((attack) => {
      if (!attack.src_ip) return
      const entry = map.get(attack.src_ip) || { protocols: new Set<string>(), ports: new Set<number>() }
      if (attack.protocol) entry.protocols.add(attack.protocol)
      if (attack.dest_port) entry.ports.add(Number(attack.dest_port))
      map.set(attack.src_ip, entry)
    })
    return map
  })
  const topIpProtocols = computed(() => (topIp.value ? getRelatedProtocols(topIp.value) : []))
  const topIpPorts = computed(() => (topIp.value ? getRelatedPorts(topIp.value) : []))
  let sourceIpRequestId = 0

  const MissingValue = defineComponent({
    name: 'MissingValue',
    props: {
      value: {
        type: [String, Number],
        default: ''
      }
    },
    setup(props) {
      const displayValue = computed(() => String(props.value || '').trim())
      return () =>
        displayValue.value
          ? h('span', displayValue.value)
          : h(
              ElTooltip,
              { content: '等待地理与 ASN 信息富化', placement: 'top' },
              { default: () => h('span', { class: 'missing-cell' }, '-') }
            )
    }
  })

  function getReadableCounts(values: number[]) {
    if (values.length < 3) return values
    const sorted = [...values].sort((a, b) => b - a)
    const second = sorted[1] || sorted[0]
    if (!second || sorted[0] <= second * 4) return values
    const cap = Math.ceil(second * 1.8)
    return values.map((value, index) => (index === 0 ? cap : value))
  }

  async function loadData() {
    const requestId = ++sourceIpRequestId
    loading.value = true
    try {
      const [ipRows, attackPage] = await Promise.all([
        fetchTopIps(10, statsRange.value),
        fetchAdminAttackLogs({
          page: 1,
          page_size: 1000,
          range: statsRange.value,
          sort: 'event_time_desc'
        }).catch(() => ({ items: [] as AdminAttackLogItem[] }))
      ])
      if (requestId !== sourceIpRequestId) return
      rows.value = ipRows
      recentAttacks.value = attackPage.items
    } finally {
      if (requestId === sourceIpRequestId) loading.value = false
    }
  }

  function getRelatedProtocols(row: TopIpItem) {
    if (row.protocols?.length) return row.protocols
    return [...(attackAggregates.value.get(row.src_ip)?.protocols || [])]
  }

  function getRelatedPorts(row: TopIpItem) {
    if (row.ports?.length) return row.ports
    return [...(attackAggregates.value.get(row.src_ip)?.ports || [])]
  }

  function goAttackLogs(query: Record<string, string | number>) {
    router.push({
      path: '/security/attack-logs',
      query: {
        range: statsRange.value,
        ...query
      }
    })
  }

  onMounted(loadData)
</script>

<style scoped lang="scss">
  .source-ip-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
    height: 100%;
  }

  .range-toolbar {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .summary-card,
  .chart-card {
    border-radius: 10px;
  }

  .label {
    color: var(--art-gray-600);
    font-size: 13px;
  }

  .value {
    margin-top: 10px;
    color: var(--art-gray-900);
    font-size: 24px;
    font-weight: 700;
    word-break: break-all;

    &.muted {
      color: var(--art-gray-700);
      font-size: 20px;
    }
  }

  .desc {
    margin-top: 8px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .card-action {
    margin-top: 8px;
    padding: 0;
  }

  .card-title {
    color: var(--art-gray-900);
    font-size: 15px;
    font-weight: 600;
  }

  .art-table-card {
    min-height: 420px;
  }

  .country-cell {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .country-flag {
    font-size: 15px;
    line-height: 1;
  }

  .missing-cell {
    color: var(--art-gray-400);
    font-size: 12px;
  }
</style>
