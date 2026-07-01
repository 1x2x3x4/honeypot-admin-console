<template>
  <div class="attack-log-page art-full-height">
    <ElCard shadow="never" class="search-card">
      <ElForm :model="filters" inline>
        <ElFormItem :label="t('tpot.attackLogs.range')">
          <select v-model="filters.range" class="filter-native-select filter-native-select--sm">
            <option v-for="item in rangeOptions" :key="item.value" :value="item.value">
              {{ item.label }}
            </option>
          </select>
        </ElFormItem>
        <ElFormItem :label="t('tpot.common.sourceIp')">
          <ElInput v-model.trim="filters.srcIp" :placeholder="t('tpot.attackLogs.sourceIpPlaceholder')" clearable />
        </ElFormItem>
        <ElFormItem :label="t('tpot.common.country')">
          <ElInput v-model.trim="filters.country" :placeholder="t('tpot.attackLogs.countryPlaceholder')" clearable />
        </ElFormItem>
        <ElFormItem :label="t('tpot.common.protocol')">
          <select v-model="filters.protocol" class="filter-native-select">
            <option value="">{{ t('tpot.attackLogs.protocolPlaceholder') }}</option>
            <option v-for="item in protocolOptions" :key="item" :value="item">
              {{ item }}
            </option>
          </select>
        </ElFormItem>
        <ElFormItem :label="t('tpot.attackLogs.destPort')">
          <ElInput v-model.trim="filters.destPort" :placeholder="t('tpot.common.port')" clearable style="width: 110px" />
        </ElFormItem>
        <ElFormItem :label="t('tpot.attackLogs.keyword')">
          <ElInput v-model.trim="filters.keyword" :placeholder="t('tpot.attackLogs.keywordPlaceholder')" clearable />
        </ElFormItem>
        <ElFormItem>
          <ElButton type="primary" @click="loadPage(1)">{{ t('tpot.common.query') }}</ElButton>
          <ElButton @click="resetFilters">{{ t('tpot.common.reset') }}</ElButton>
        </ElFormItem>
      </ElForm>
    </ElCard>

    <ElCard shadow="never" class="art-table-card">
      <ArtTableHeader layout="refresh,fullscreen" :loading="loading" @refresh="loadPage(pagination.page)">
        <template #left>
          <ElSpace wrap>
            <ElText>{{ t('tpot.attackLogs.currentPageRows', { count: displayRows.length }) }}</ElText>
            <ElText type="info">{{ t('tpot.attackLogs.totalRows', { count: total }) }}</ElText>
            <ElText v-if="isAllRowsLoaded" type="success">{{ t('tpot.attackLogs.allRowsLoaded') }}</ElText>
            <ElText v-if="errorMessage" type="danger">{{ errorMessage }}</ElText>
          </ElSpace>
        </template>
        <template #right>
          <ElButton :disabled="loading" @click="loadAllRows">
            {{ t('tpot.attackLogs.loadAllRows') }}
          </ElButton>
        </template>
      </ArtTableHeader>

      <ElTable
        class="attack-log-table"
        :data="displayRows"
        height="100%"
        @row-dblclick="openDetail"
      >
        <template #empty>
          <ElEmpty :description="errorMessage || t('tpot.attackLogs.empty')" :image-size="90" />
        </template>
        <ElTableColumn prop="event_time_cn" :label="t('tpot.common.time')" min-width="170">
          <template #default="{ row }">{{ formatDateTime(row.event_time_cn || row.event_time) }}</template>
        </ElTableColumn>
        <ElTableColumn prop="src_ip" :label="t('tpot.common.sourceIp')" min-width="145" />
        <ElTableColumn prop="src_country" :label="t('tpot.common.country')" min-width="130">
          <template #default="{ row }">
            <span class="country-cell">
              <span v-if="getCountryFlag(row.src_country_code, row.src_country)" class="country-flag">
                {{ getCountryFlag(row.src_country_code, row.src_country) }}
              </span>
              {{ getDisplayCountry(row.src_country_code, row.src_country) }}
            </span>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="src_city" :label="t('tpot.common.city')" min-width="110" />
        <ElTableColumn prop="src_asn" label="ASN" min-width="110" />
        <ElTableColumn prop="src_as_org" :label="t('tpot.common.asOrg')" min-width="220">
          <template #default="{ row }">
            <LongText :value="row.src_as_org" />
          </template>
        </ElTableColumn>
        <ElTableColumn prop="protocol" :label="t('tpot.common.protocol')" width="100">
          <template #default="{ row }">
            <ElTag effect="plain">{{ row.protocol || '-' }}</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="dest_port" :label="t('tpot.attackLogs.destPort')" width="105" />
        <ElTableColumn prop="honeypot_type" :label="t('tpot.common.honeypot')" min-width="110">
          <template #default="{ row }">{{ getHoneypotText(row.honeypot_type) }}</template>
        </ElTableColumn>
        <ElTableColumn prop="action" :label="t('tpot.attackLogs.action')" min-width="110">
          <template #default="{ row }">{{ getActionText(row.action) }}</template>
        </ElTableColumn>
        <ElTableColumn prop="status" :label="t('tpot.common.status')" width="100">
          <template #default="{ row }">
            <ElTag :type="getStatusTagType(row.status)" effect="light">
              {{ getStatusText(row.status) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="ip_reputation" :label="t('tpot.attackLogs.reputation')" min-width="120">
          <template #default="{ row }">
            <ElTag :type="getReputationTagType(row.ip_reputation)" effect="light">
              {{ getReputationText(row.ip_reputation) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn
          :label="t('tpot.attackLogs.operation')"
          width="168"
          align="center"
          class-name="operation-column"
          label-class-name="operation-column-header"
        >
          <template #default="{ row }">
            <div class="operation-buttons">
              <ElButton
                class="log-action-button"
                circle
                text
                type="primary"
                :title="t('tpot.common.details')"
                :aria-label="t('tpot.common.details')"
                @click.stop="openDetail(row)"
              >
                <ArtSvgIcon icon="ri:file-search-line" />
              </ElButton>
              <ElButton
                class="log-action-button"
                circle
                text
                type="primary"
                :title="t('tpot.common.copyIp')"
                :aria-label="t('tpot.common.copyIp')"
                @click.stop="copyText(row.src_ip)"
              >
                <ArtSvgIcon icon="ri:file-copy-line" />
              </ElButton>
              <ElButton
                class="log-action-button"
                circle
                text
                type="primary"
                :title="t('tpot.common.copyIoc')"
                :aria-label="t('tpot.common.copyIoc')"
                @click.stop="copyIoc(row)"
              >
                <ArtSvgIcon icon="ri:shield-keyhole-line" />
              </ElButton>
              <ElButton
                class="log-action-button"
                circle
                text
                type="primary"
                :title="t('tpot.common.copyJson')"
                :aria-label="t('tpot.common.copyJson')"
                @click.stop="copyJson(row)"
              >
                <ArtSvgIcon icon="ri:braces-line" />
              </ElButton>
            </div>
          </template>
        </ElTableColumn>
      </ElTable>

      <div class="pagination-row">
        <label class="page-size-select">
          <span>每页条数</span>
          <select v-model.number="pagination.pageSize" aria-label="每页条数" @change="handleSizeChange">
            <option v-for="size in pageSizeOptions" :key="size" :value="size">
              {{ size }}条/页
            </option>
          </select>
        </label>
        <ElPagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :total="total"
          layout="total, prev, pager, next, jumper"
          background
          @current-change="handleCurrentChange"
        />
      </div>
    </ElCard>

    <ElDrawer v-model="drawerVisible" size="720px" class="attack-log-drawer">
      <template #header>
        <div class="drawer-header">
          <span>{{ t('tpot.attackLogs.drawerTitle') }}</span>
          <ElSpace>
            <ElButton v-if="selectedAttack" size="small" @click="copyIoc(selectedAttack)">
              {{ t('tpot.common.copyIoc') }}
            </ElButton>
            <ElButton v-if="selectedAttack" size="small" type="primary" @click="copyJson(selectedAttack)">
              {{ t('tpot.common.copyJson') }}
            </ElButton>
          </ElSpace>
        </div>
      </template>
      <template v-if="selectedAttack">
        <ElDescriptions :column="1" border>
          <ElDescriptionsItem label="MySQL ID">{{ selectedAttack.id }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.common.time')">
            {{ formatDateTime(selectedAttack.event_time_cn || selectedAttack.event_time) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.common.sourceIp')">{{ selectedAttack.src_ip || '-' }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.attackLogs.countryCity')">
            {{ getDisplayCountry(selectedAttack.src_country_code, selectedAttack.src_country) }} / {{ selectedAttack.src_city || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.attackLogs.asnOrg')">
            <span class="detail-long-text">{{ selectedAttack.src_asn || '-' }} / {{ selectedAttack.src_as_org || '-' }}</span>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.attackLogs.protocolPort')">
            {{ selectedAttack.protocol || '-' }} / {{ selectedAttack.dest_port || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.common.honeypot')">{{ getHoneypotText(selectedAttack.honeypot_type) }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.attackLogs.action')">
            {{ getActionText(selectedAttack.action) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.common.status')">{{ getStatusText(selectedAttack.status) }}</ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.attackLogs.usernamePassword')">
            {{ selectedAttack.username || '-' }} / {{ selectedAttack.password || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.attackLogs.target')">
            {{ selectedAttack.target_public_ip || selectedAttack.dest_ip || '-' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="HTTP">
            <span class="detail-long-text">{{ selectedAttack.http_method || '-' }} {{ selectedAttack.http_uri || '' }}</span>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="Elasticsearch">
            <span class="detail-long-text">{{ selectedAttack.es_index || '-' }} / {{ selectedAttack.es_doc_id || '-' }}</span>
          </ElDescriptionsItem>
          <ElDescriptionsItem :label="t('tpot.attackLogs.logPath')">
            <span class="detail-long-text">{{ selectedAttack.log_path || '-' }}</span>
          </ElDescriptionsItem>
        </ElDescriptions>
        <ElDivider>{{ t('tpot.attackLogs.rawJson') }}</ElDivider>
        <pre class="json-block">{{ selectedRawJson }}</pre>
      </template>
    </ElDrawer>
  </div>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import ArtTableHeader from '@/components/core/tables/art-table-header/index.vue'
  import { fetchAdminAttackLogs } from '@/api/tpot'
  import type { AdminAttackLogItem, TpotStatsRange } from '@/types/tpot'
  import {
    formatDateTime,
    getActionText,
    getCountryFlag,
    getDisplayCountry,
    getHoneypotText,
    getReputationTagType,
    getReputationText,
    getStatusTagType,
    getStatusText
  } from '@/utils/tpotDisplay'
  import { useAttackDataSync } from '@/hooks/core/useAttackDataSync'

  defineOptions({ name: 'AttackLogs' })

  const { t } = useI18n()
  const route = useRoute()
  const loading = ref(false)
  const rows = ref<AdminAttackLogItem[]>([])
  const allRows = ref<AdminAttackLogItem[]>([])
  const total = ref(0)
  const errorMessage = ref('')
  const drawerVisible = ref(false)
  const selectedAttack = ref<AdminAttackLogItem>()
  const filters = reactive({
    range: 'all' as TpotStatsRange,
    srcIp: '',
    country: '',
    protocol: '',
    destPort: '',
    keyword: ''
  })
  const pagination = reactive({
    page: 1,
    pageSize: 100
  })
  const MAX_ATTACK_LOG_PAGE_SIZE = 50000
  const pageSizeOptions = [100, 200, 500, 1000, 5000, 10000]
  const clientSideAllRows = ref(false)
  let attackLogRequestId = 0

  const rangeOptions = computed<Array<{ label: string; value: TpotStatsRange }>>(() => [
    { label: t('tpot.common.oneMinute'), value: '1m' },
    { label: t('tpot.common.oneHour'), value: '1h' },
    { label: t('tpot.common.twentyFourHours'), value: '24h' },
    { label: t('tpot.common.all'), value: 'all' }
  ])
  const protocolOptions = ['ssh', 'http', 'https', 'telnet', 'ftp', 'smtp', 'rdp', 'unknown']
  let filterTimer: number | null = null
  let applyingRouteFilters = false

  const selectedRawJson = computed(() => {
    if (!selectedAttack.value) return ''
    return getRowJson(selectedAttack.value)
  })
  const displayRows = computed(() => {
    if (!clientSideAllRows.value) return rows.value
    const start = (pagination.page - 1) * pagination.pageSize
    return allRows.value.slice(start, start + pagination.pageSize)
  })
  const isAllRowsLoaded = computed(() => total.value > 0 && clientSideAllRows.value && allRows.value.length >= total.value)

  const LongText = defineComponent({
    name: 'LongText',
    props: {
      value: {
        type: [String, Number],
        default: ''
      }
    },
    setup(props) {
      const displayValue = computed(() => String(props.value || '-'))
      return () =>
        h('span', { class: 'table-ellipsis', title: displayValue.value }, displayValue.value)
    }
  })

  function clearFilterTimer() {
    if (!filterTimer) return
    window.clearTimeout(filterTimer)
    filterTimer = null
  }

  function getDestPort() {
    if (!filters.destPort) return undefined
    if (!/^\d+$/.test(filters.destPort)) {
      ElMessage.warning(t('tpot.attackLogs.portWarning'))
      return null
    }
    const port = Number(filters.destPort)
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      ElMessage.warning(t('tpot.attackLogs.portWarning'))
      return null
    }
    return port
  }

  function buildQuery(page: number, pageSize: number) {
    const destPort = getDestPort()
    if (destPort === null) return null

    return {
      page,
      page_size: pageSize,
      range: filters.range,
      src_ip: filters.srcIp,
      country: filters.country,
      protocol: filters.protocol,
      dest_port: destPort,
      keyword: filters.keyword,
      sort: 'event_time_desc'
    }
  }

  async function loadPage(page = 1) {
    const query = buildQuery(page, pagination.pageSize)
    if (!query) return

    const requestId = ++attackLogRequestId
    clientSideAllRows.value = false
    allRows.value = []
    pagination.page = page
    loading.value = true
    errorMessage.value = ''
    try {
      const data = await fetchAdminAttackLogs(query)
      if (requestId !== attackLogRequestId) return
      rows.value = data.items
      total.value = data.total
      pagination.page = data.page
      pagination.pageSize = data.page_size
    } catch {
      if (requestId !== attackLogRequestId) return
      rows.value = []
      total.value = 0
      errorMessage.value = t('tpot.attackLogs.apiError')
    } finally {
      if (requestId === attackLogRequestId) loading.value = false
    }
  }

  function handleCurrentChange(page: number) {
    if (clientSideAllRows.value) {
      pagination.page = page
      return
    }
    loadPage(page)
  }

  function handleSizeChange() {
    if (clientSideAllRows.value) {
      pagination.page = 1
      return
    }
    loadPage(1)
  }

  async function loadAllRows() {
    const countQuery = buildQuery(1, 1)
    if (!countQuery) return

    const requestId = ++attackLogRequestId
    loading.value = true
    errorMessage.value = ''
    try {
      const summary = await fetchAdminAttackLogs(countQuery)
      if (requestId !== attackLogRequestId) return

      if (summary.total > MAX_ATTACK_LOG_PAGE_SIZE) {
        ElMessage.warning(
          t('tpot.attackLogs.partialRowsLoaded', {
            count: MAX_ATTACK_LOG_PAGE_SIZE,
            total: summary.total
          })
        )
        clientSideAllRows.value = false
        allRows.value = []
        await loadPage(1)
        return
      }

      const query = buildQuery(1, Math.max(1, summary.total))
      if (!query) return
      const data = await fetchAdminAttackLogs(query)
      if (requestId !== attackLogRequestId) return
      allRows.value = data.items
      rows.value = []
      total.value = data.total
      pagination.page = 1
      pagination.pageSize = Math.min(1000, Math.max(100, data.items.length || 100))
      clientSideAllRows.value = true
    } catch {
      if (requestId !== attackLogRequestId) return
      allRows.value = []
      rows.value = []
      total.value = 0
      clientSideAllRows.value = false
      errorMessage.value = t('tpot.attackLogs.apiError')
    } finally {
      if (requestId === attackLogRequestId) loading.value = false
    }
  }

  function getQueryString(key: string) {
    const value = route.query[key]
    return Array.isArray(value) ? value[0] || '' : value || ''
  }

  function applyRouteFilters() {
    applyingRouteFilters = true
    filters.range = (getQueryString('range') as TpotStatsRange) || filters.range
    filters.srcIp = getQueryString('src_ip') || getQueryString('srcIp')
    filters.country = getQueryString('country')
    filters.protocol = getQueryString('protocol')
    filters.destPort = getQueryString('dest_port') || getQueryString('destPort')
    filters.keyword = getQueryString('keyword')
    nextTick(() => {
      applyingRouteFilters = false
    })
  }

  function resetFilters() {
    filters.range = 'all'
    filters.srcIp = ''
    filters.country = ''
    filters.protocol = ''
    filters.destPort = ''
    filters.keyword = ''
  }

  function openDetail(row: AdminAttackLogItem) {
    selectedAttack.value = row
    drawerVisible.value = true
  }

  async function copyText(value: string) {
    if (!value) return
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value)
      } else {
        const textarea = document.createElement('textarea')
        textarea.value = value
        textarea.style.position = 'fixed'
        textarea.style.opacity = '0'
        document.body.appendChild(textarea)
        textarea.select()
        document.execCommand('copy')
        document.body.removeChild(textarea)
      }
      ElMessage.success(t('tpot.common.copied'))
    } catch {
      ElMessage.error(t('tpot.common.copyFailed'))
    }
  }

  function getRowJson(row: AdminAttackLogItem) {
    return JSON.stringify(row.raw_json || row, null, 2)
  }

  function copyJson(row: AdminAttackLogItem) {
    copyText(getRowJson(row))
  }

  function copyIoc(row: AdminAttackLogItem) {
    const content = [row.src_ip, row.protocol, row.dest_port, row.honeypot_type].filter(Boolean).join(',')
    copyText(content)
  }

  watch(
    () => ({ ...filters }),
    () => {
      if (applyingRouteFilters) return
      clearFilterTimer()
      filterTimer = window.setTimeout(() => loadPage(1), 300)
    }
  )

  watch(
    () => route.query,
    () => {
      applyRouteFilters()
      loadPage(1)
    }
  )

  onMounted(() => {
    applyRouteFilters()
    loadPage(1)
  })
  useAttackDataSync(() => loadPage(pagination.page))
  onBeforeUnmount(clearFilterTimer)
</script>

<style scoped lang="scss">
  .attack-log-page {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .search-card {
    flex: none;
  }

  .art-table-card {
    min-height: 0;
    overflow: hidden;
  }

  :deep(.art-table-card > .el-card__body) {
    display: flex;
    min-height: 0;
    flex: 1;
    flex-direction: column;
  }

  .attack-log-table {
    min-height: 0;
    flex: 1;
  }

  .pagination-row {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    padding-top: 14px;
  }

  .filter-native-select,
  .page-size-select select {
    height: 32px;
    padding: 0 28px 0 11px;
    color: var(--el-text-color-regular);
    line-height: 32px;
    background: var(--el-fill-color-blank);
    border: 1px solid var(--el-border-color);
    border-radius: 4px;
    outline: none;
    transition:
      border-color 0.2s,
      box-shadow 0.2s;
  }

  .filter-native-select {
    width: 130px;
  }

  .filter-native-select--sm {
    width: 120px;
  }

  .filter-native-select:focus,
  .page-size-select select:focus {
    border-color: var(--el-color-primary);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--el-color-primary) 15%, transparent);
  }

  .page-size-select {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: var(--el-text-color-regular);
    font-size: 14px;
    white-space: nowrap;
  }

  .operation-buttons {
    display: flex;
    gap: 4px;
    align-items: center;
    justify-content: center;
    min-width: 136px;
  }

  .log-action-button {
    width: 28px;
    height: 28px;
    font-size: 15px;
  }

  :deep(.attack-log-table .el-table__fixed-right) {
    z-index: 8;
    box-shadow: -10px 0 18px -16px rgb(15 23 42 / 45%);
  }

  :deep(.attack-log-table .operation-column),
  :deep(.attack-log-table .operation-column-header) {
    padding-right: 10px;
    padding-left: 10px;
    background: var(--el-bg-color);
  }

  .table-ellipsis {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: bottom;
    white-space: nowrap;
  }

  .country-cell {
    display: inline-flex;
    max-width: 100%;
    align-items: center;
    gap: 6px;
  }

  .country-flag {
    flex: none;
    font-size: 15px;
    line-height: 1;
  }

  .drawer-header {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .detail-long-text {
    word-break: break-all;
    white-space: pre-wrap;
  }

  .json-block {
    max-height: 420px;
    padding: 12px;
    overflow: auto;
    color: var(--art-gray-800);
    font-size: 12px;
    line-height: 1.6;
    background: var(--art-gray-100);
    border-radius: 8px;
    white-space: pre-wrap;
    word-break: break-all;
  }

  :global(.attack-log-tooltip) {
    max-width: min(720px, 80vw);
    white-space: pre-wrap;
    word-break: break-all;
  }

  :deep(.attack-log-drawer .el-drawer__body) {
    overflow: auto;
  }

  @media screen and (width <= 768px) {
    :deep(.attack-log-drawer) {
      width: 92vw !important;
    }

    .pagination-row {
      justify-content: flex-start;
      overflow-x: auto;
    }
  }
</style>
