<template>
  <div class="service-type-page">
    <ElRow :gutter="16">
      <ElCol :xs="24" :lg="8">
        <ElCard class="summary-card" shadow="never" v-loading="loading">
          <div class="label">{{ t('tpot.common.topProtocol') }}</div>
          <div class="value">{{ topProtocol?.protocol || '-' }}</div>
          <div class="desc">
            {{ topProtocol ? t('tpot.common.attackTimes', { count: formatNumber(topProtocol.count) }) : t('tpot.common.noData') }}
          </div>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :lg="8">
        <ElCard class="summary-card" shadow="never" v-loading="loading">
          <div class="label">{{ t('tpot.common.relatedPorts') }}</div>
          <div class="value">{{ joinList(topProtocol?.ports) }}</div>
          <div class="desc">{{ t('tpot.serviceTypes.protocolPorts') }}</div>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :lg="8">
        <ElCard class="summary-card" shadow="never" v-loading="loading">
          <div class="label">{{ t('tpot.serviceTypes.sourceIpCount') }}</div>
          <div class="value">{{ topProtocol?.source_ip_count || '-' }}</div>
          <div class="desc">该协议关联的去重源 IP</div>
          <ElButton v-if="topProtocol" class="card-action" size="small" type="primary" link @click="goAttackLogs(topProtocol.protocol)">
            查看日志
          </ElButton>
        </ElCard>
      </ElCol>
    </ElRow>

    <ElRow :gutter="16">
      <ElCol :xs="24" :lg="14">
        <ElCard class="chart-card" shadow="never">
          <template #header>
            <div class="card-title">{{ t('tpot.serviceTypes.protocolAttackCount') }}</div>
          </template>
          <ArtBarChart
            height="18rem"
            :loading="loading"
            :data="counts"
            :xAxisData="labels"
            :showAxisLine="false"
          />
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :lg="10">
        <ElCard class="chart-card" shadow="never">
          <template #header>
            <div class="card-title">{{ t('tpot.overview.protocolDistribution') }}</div>
          </template>
          <ArtRingChart
            height="18rem"
            :loading="loading"
            :data="ringData"
            :showLegend="true"
            legendPosition="bottom"
            :centerText="t('tpot.serviceTypes.service')"
          />
        </ElCard>
      </ElCol>
    </ElRow>

    <ElCard class="art-table-card" shadow="never">
      <ArtTableHeader :loading="loading" layout="refresh,size,fullscreen,settings" @refresh="loadData">
        <template #left>
          <ElText>{{ t('tpot.serviceTypes.statistics') }}</ElText>
        </template>
      </ArtTableHeader>
      <ElTable :data="rows" height="100%" v-loading="loading">
        <ElTableColumn type="index" :label="t('tpot.common.rank')" width="70" />
        <ElTableColumn prop="protocol" :label="t('tpot.common.protocol')" width="120" fixed>
          <template #default="{ row }">
            <ElTag effect="plain">{{ row.protocol }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="count" :label="t('tpot.common.attackCount')" width="120" sortable />
        <ElTableColumn prop="source_ip_count" :label="t('tpot.serviceTypes.sourceIpCount')" width="110" sortable />
        <ElTableColumn :label="t('tpot.common.relatedPorts')" min-width="180">
          <template #default="{ row }">{{ joinList(row.ports) }}</template>
        </ElTableColumn>
        <ElTableColumn prop="last_attack_time" :label="t('tpot.common.lastAttackTime')" min-width="180">
          <template #default="{ row }">{{ formatDateTime(row.last_attack_time) }}</template>
        </ElTableColumn>
        <ElTableColumn label="日志" width="96" fixed="right" align="center">
          <template #default="{ row }">
            <ElButton size="small" type="primary" link @click="goAttackLogs(row.protocol)">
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
  import ArtRingChart from '@/components/core/charts/art-ring-chart/index.vue'
  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import { fetchProtocolStats } from '@/api/tpot'
  import type { ProtocolStatsItem } from '@/types/tpot'
  import { formatDateTime, formatNumber, joinList } from '@/utils/tpotDisplay'

  defineOptions({ name: 'ServiceTypes' })

  const { t } = useI18n()
  const router = useRouter()
  const loading = ref(false)
  const statsRange = '24h' as const
  const rows = ref<ProtocolStatsItem[]>([])
  const topProtocol = computed(() => rows.value[0])
  const labels = computed(() => rows.value.map((item) => item.protocol))
  const counts = computed(() => rows.value.map((item) => item.count))
  const ringData = computed(() => rows.value.map((item) => ({ name: item.protocol, value: item.count })))
  let protocolRequestId = 0

  async function loadData() {
    const requestId = ++protocolRequestId
    loading.value = true
    try {
      const data = await fetchProtocolStats(statsRange)
      if (requestId === protocolRequestId) rows.value = data
    } finally {
      if (requestId === protocolRequestId) loading.value = false
    }
  }

  function goAttackLogs(protocol: string) {
    router.push({
      path: '/security/attack-logs',
      query: {
        range: '24h',
        protocol
      }
    })
  }

  onMounted(loadData)
</script>

<style scoped lang="scss">
  .service-type-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
    height: 100%;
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
    word-break: break-word;

    &.ellipsis {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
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
    min-height: 360px;
  }
</style>
