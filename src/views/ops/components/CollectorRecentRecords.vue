<template>
  <ElCard class="records-panel" shadow="never">
    <template #header>
      <div class="panel-header">
        <div>
          <div class="panel-title">{{ t('tpot.collectorRecords.title') }}</div>
          <div class="panel-subtitle">{{ t('tpot.collectorRecords.subtitle') }}</div>
        </div>
        <ElTag effect="plain">{{ t('tpot.common.rowsValue', { count: records.length }) }}</ElTag>
      </div>
    </template>

    <ElTable
      class="records-table"
      :data="records"
      height="360"
      scrollbar-always-on
      v-loading="loading"
    >
      <ElTableColumn prop="created_at" :label="t('tpot.collectorRecords.createdAt')" min-width="170">
        <template #default="{ row }">{{ formatDateTime(row.created_at) }}</template>
      </ElTableColumn>
      <ElTableColumn prop="src_ip" :label="t('tpot.common.sourceIp')" min-width="140" />
      <ElTableColumn prop="protocol" :label="t('tpot.common.protocol')" width="100">
        <template #default="{ row }">
          <ElTag effect="plain">{{ row.protocol }}</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="dest_port" :label="t('tpot.common.port')" width="90" />
      <ElTableColumn prop="status" :label="t('tpot.common.status')" width="110">
        <template #default="{ row }">
          <ElTag :type="getRecordStatusTagType(row)" effect="light">
            {{ getRecordStatusText(row) }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="es_doc_id" label="es_doc_id" min-width="220">
        <template #default="{ row }">
          <div class="doc-id-cell">
            <ElTooltip :content="row.es_doc_id || '-'" placement="top">
              <span>{{ truncateMiddle(row.es_doc_id || '-') }}</span>
            </ElTooltip>
            <ElButton
              v-if="row.es_doc_id"
              class="copy-button"
              link
              type="primary"
              @click="copyText(row.es_doc_id)"
            >
              <ArtSvgIcon icon="ri:file-copy-line" />
            </ElButton>
          </div>
        </template>
      </ElTableColumn>
    </ElTable>
  </ElCard>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import type { CollectorRecentRecord } from '@/types/tpot'
  import { formatDateTime } from '@/utils/tpotDisplay'

  withDefaults(defineProps<{
    records: CollectorRecentRecord[]
    loading?: boolean
  }>(), {
    loading: false
  })
  const { t } = useI18n()

  function hasMissingRequiredField(row: CollectorRecentRecord) {
    return !row.created_at || !row.src_ip || !row.protocol || !row.dest_port || !row.es_doc_id
  }

  function getRecordStatusText(row: CollectorRecentRecord) {
    if (hasMissingRequiredField(row)) return '缺失字段'
    if (!row.status || row.status === '-' || row.status === 'unknown') return '未标记'
    if (row.status === 'successful' || row.status === 'connection') return '正常'
    return row.status
  }

  function getRecordStatusTagType(row: CollectorRecentRecord) {
    if (hasMissingRequiredField(row)) return 'warning'
    if (!row.status || row.status === '-' || row.status === 'unknown') return 'info'
    if (row.status === 'successful' || row.status === 'connection') return 'success'
    if (row.status === 'failed') return 'danger'
    if (row.status === 'blocked') return 'warning'
    return 'info'
  }

  function truncateMiddle(value: string, max = 30) {
    if (value.length <= max) return value
    const edge = Math.floor((max - 3) / 2)
    return `${value.slice(0, edge)}...${value.slice(-edge)}`
  }

  async function copyText(value: string) {
    if (!value || value === '-') return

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
</script>

<style scoped lang="scss">
  .records-panel {
    border-radius: 8px;

    :deep(.el-card__body) {
      padding-bottom: 16px;
    }
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .panel-title {
    color: var(--art-gray-900);
    font-size: 16px;
    font-weight: 700;
  }

  .panel-subtitle {
    margin-top: 6px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .records-table {
    border-bottom: 1px solid var(--art-card-border);

    :deep(.el-table__header-wrapper),
    :deep(.el-table__fixed-header-wrapper) {
      position: sticky;
      top: 0;
      z-index: 2;
    }

    :deep(.el-scrollbar__bar.is-horizontal) {
      display: block;
    }
  }

  .doc-id-cell {
    display: flex;
    align-items: center;
    min-width: 0;
    gap: 6px;
  }

  .doc-id-cell span {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .copy-button {
    flex: 0 0 auto;
  }

  @media screen and (width <= 768px) {
    .panel-header {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>
