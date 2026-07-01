<template>
  <div class="resource-metric-card">
    <div class="metric-head">
      <span class="metric-title">
        <ArtSvgIcon v-if="icon" :icon="icon" class="metric-icon" />
        {{ title }}
      </span>
      <ElTag v-if="status" :type="getResourceStatusType(status)" effect="light" size="small">
        {{ getResourceStatusText(status) }}
      </ElTag>
    </div>
    <div class="metric-value">{{ value }}</div>
    <ElProgress
      v-if="normalizedPercentage !== null"
      class="metric-progress"
      :percentage="normalizedPercentage"
      :status="progressStatus"
      :show-text="false"
    />
    <div class="metric-desc">{{ desc }}</div>
  </div>
</template>

<script setup lang="ts">
  import { getResourceStatusText, getResourceStatusType } from '@/utils/tpotDisplay'

  const props = defineProps<{
    title: string
    value: string
    desc?: string
    icon?: string
    status?: string
    percentage?: number | null
    progressStatus?: 'success' | 'exception' | 'warning'
  }>()

  const normalizedPercentage = computed(() => {
    if (props.percentage === null || props.percentage === undefined) return null
    return Math.min(100, Math.max(0, Math.round(props.percentage)))
  })
</script>

<style scoped lang="scss">
  .resource-metric-card {
    min-height: 118px;
    padding: 14px;
    border: 1px solid var(--art-card-border);
    border-radius: 8px;
    background: var(--art-main-bg-color);
  }

  .metric-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .metric-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    color: var(--art-gray-600);
    font-size: 13px;
  }

  .metric-icon {
    color: var(--el-color-primary);
    font-size: 16px;
  }

  .metric-value {
    margin-top: 12px;
    color: var(--art-gray-900);
    font-size: 24px;
    font-weight: 700;
    line-height: 1.2;
    word-break: break-all;
  }

  .metric-progress {
    margin-top: 12px;
  }

  .metric-desc {
    margin-top: 8px;
    color: var(--art-gray-500);
    font-size: 12px;
  }
</style>
