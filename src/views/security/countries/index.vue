<template>
  <div class="country-page">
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
          <div class="label">{{ t('tpot.countries.topSourceCountry') }}</div>
          <div class="value country-summary">
            <span v-if="getCountryFlag(topCountry?.country_code, topCountry?.country)" class="country-flag">
              {{ getCountryFlag(topCountry?.country_code, topCountry?.country) }}
            </span>
            {{ topCountry ? getDisplayCountry(topCountry.country_code, topCountry.country) : '-' }}
          </div>
          <div class="desc">
            {{ topCountry ? t('tpot.common.attackTimes', { count: formatNumber(topCountry.count) }) : t('tpot.common.noData') }}
          </div>
          <ElButton v-if="topCountry" class="card-action" size="small" type="primary" link @click="goAttackLogs(topCountry)">
            查看日志
          </ElButton>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :lg="8">
        <ElCard class="summary-card" shadow="never" v-loading="loading">
          <div class="label">{{ t('tpot.common.topProtocol') }}</div>
          <div class="value">{{ topCountry?.top_protocol || '-' }}</div>
          <div class="desc">{{ t('tpot.countries.commonProtocol') }}</div>
        </ElCard>
      </ElCol>
      <ElCol :xs="24" :lg="8">
        <ElCard class="summary-card" shadow="never" v-loading="loading">
          <div class="label">{{ t('tpot.common.lastAttackTime') }}</div>
          <div class="value small">{{ formatDateTime(topCountry?.last_attack_time) }}</div>
          <div class="desc">{{ t('tpot.countries.latestEventTime') }}</div>
        </ElCard>
      </ElCol>
    </ElRow>

    <ElCard class="chart-card" shadow="never">
      <template #header>
        <div class="card-title">{{ t('tpot.countries.ranking') }}</div>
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
          <ElText>{{ t('tpot.countries.topCount', { count: rows.length }) }}</ElText>
        </template>
      </ArtTableHeader>
      <ElTable :data="rows" height="100%" v-loading="loading">
        <ElTableColumn type="index" :label="t('tpot.common.rank')" width="70" />
        <ElTableColumn prop="country" :label="t('tpot.common.country')" min-width="160" fixed>
          <template #default="{ row }">
            <span class="country-cell">
              <ElTooltip :content="countryTooltip(row)" placement="top">
                <span v-if="getCountryFlag(row.country_code, row.country)" class="country-flag">
                  {{ getCountryFlag(row.country_code, row.country) }}
                </span>
              </ElTooltip>
              {{ getDisplayCountry(row.country_code, row.country) }}
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="country_code" :label="t('tpot.countries.countryCode')" width="110" />
        <ElTableColumn prop="count" :label="t('tpot.common.attackCount')" width="120" sortable />
        <ElTableColumn prop="top_protocol" :label="t('tpot.common.topProtocol')" width="120">
          <template #default="{ row }">
            <ElTag effect="plain">{{ row.top_protocol }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="last_attack_time" :label="t('tpot.common.lastAttackTime')" min-width="180">
          <template #default="{ row }">{{ formatDateTime(row.last_attack_time) }}</template>
        </ElTableColumn>
        <ElTableColumn label="日志" width="96" fixed="right" align="center">
          <template #default="{ row }">
            <ElButton size="small" type="primary" link @click="goAttackLogs(row)">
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
  import { fetchTopCountries } from '@/api/tpot'
  import type { TopCountryItem, TpotStatsRange } from '@/types/tpot'
  import { formatDateTime, formatNumber, getCountryFlag, getDisplayCountry } from '@/utils/tpotDisplay'

  defineOptions({ name: 'Countries' })

  const { t } = useI18n()
  const router = useRouter()
  const loading = ref(false)
  const statsRange = ref<TpotStatsRange>('24h')
  const rangeOptions = computed<Array<{ label: string; value: TpotStatsRange }>>(() => [
    { label: t('tpot.common.last24Hours'), value: '24h' },
    { label: t('tpot.common.all'), value: 'all' }
  ])
  const rows = ref<TopCountryItem[]>([])
  const topCountry = computed(() => rows.value[0])
  const labels = computed(() => rows.value.map((item) => getDisplayCountry(item.country_code, item.country)))
  const counts = computed(() => rows.value.map((item) => item.count))
  const chartCounts = computed(() => getReadableCounts(counts.value))
  const recentWindowEmpty = computed(() => !loading.value && statsRange.value === '24h' && rows.value.length === 0)
  let countryRequestId = 0

  function getReadableCounts(values: number[]) {
    if (values.length < 3) return values
    const sorted = [...values].sort((a, b) => b - a)
    const second = sorted[1] || sorted[0]
    if (!second || sorted[0] <= second * 4) return values
    const cap = Math.ceil(second * 1.8)
    return values.map((value, index) => (index === 0 ? cap : value))
  }

  async function loadData() {
    const requestId = ++countryRequestId
    loading.value = true
    try {
      const data = await fetchTopCountries(10, statsRange.value)
      if (requestId === countryRequestId) rows.value = data
    } finally {
      if (requestId === countryRequestId) loading.value = false
    }
  }

  function countryTooltip(row: TopCountryItem) {
    return `${getDisplayCountry(row.country_code, row.country)} / ${row.country_code || '-'}`
  }

  function goAttackLogs(row: TopCountryItem) {
    router.push({
      path: '/security/attack-logs',
      query: {
        range: statsRange.value,
        country: row.country_code || row.country
      }
    })
  }

  onMounted(loadData)
</script>

<style scoped lang="scss">
  .country-page {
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

    &.small {
      font-size: 18px;
    }
  }

  .country-summary,
  .country-cell {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .country-cell {
    gap: 6px;
  }

  .country-flag {
    font-size: 16px;
    line-height: 1;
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
