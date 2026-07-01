<template>
  <div class="ops-health-grid">
    <ElCard v-for="item in items" :key="item.title" class="health-card" shadow="never" v-loading="loading">
      <div class="health-head">
        <span class="health-title">
          <ArtSvgIcon v-if="item.icon" :icon="item.icon" class="health-icon" />
          {{ item.title }}
        </span>
        <ElTag :type="getResourceStatusType(item.status)" effect="light">
          {{ getResourceStatusText(item.status) }}
        </ElTag>
      </div>
      <div class="health-value">{{ item.value }}</div>
      <div class="health-desc">{{ item.desc }}</div>
      <div class="health-time">{{ item.updatedAt }}</div>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { getResourceStatusText, getResourceStatusType } from '@/utils/tpotDisplay'

  export interface OpsHealthItem {
    title: string
    status: string
    value: string
    desc: string
    updatedAt: string
    icon?: string
  }

  withDefaults(defineProps<{
    items: OpsHealthItem[]
    loading?: boolean
  }>(), {
    loading: false
  })
</script>

<style scoped lang="scss">
  .ops-health-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 16px;
  }

  .health-card {
    border-radius: 8px;
  }

  .health-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    color: var(--art-gray-700);
    font-size: 13px;
  }

  .health-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }

  .health-icon {
    color: var(--el-color-primary);
    font-size: 16px;
  }

  .health-value {
    margin-top: 12px;
    color: var(--art-gray-900);
    font-size: 24px;
    font-weight: 700;
    line-height: 1.2;
    word-break: break-all;
  }

  .health-desc,
  .health-time {
    margin-top: 8px;
    color: var(--art-gray-500);
    font-size: 12px;
    word-break: break-all;
  }
</style>
