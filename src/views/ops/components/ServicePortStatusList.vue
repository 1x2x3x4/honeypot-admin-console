<template>
  <div class="service-port-list">
    <div v-for="item in items" :key="`${item.name}-${item.port}`" class="service-port-item">
      <div class="service-main">
        <div class="service-name">{{ item.name }}</div>
        <div class="service-desc">{{ item.description || '-' }}</div>
      </div>
      <div class="service-meta">
        <span>{{ item.host }}:{{ item.port }}</span>
        <ElTag :type="getResourceStatusType(item.status)" effect="light" size="small">
          {{ getResourceStatusText(item.status) }}
        </ElTag>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import type { ServicePortStatus } from '@/types/tpot'
  import { getResourceStatusText, getResourceStatusType } from '@/utils/tpotDisplay'

  defineProps<{
    items: ServicePortStatus[]
  }>()
</script>

<style scoped lang="scss">
  .service-port-list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .service-port-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 62px;
    padding: 12px;
    border: 1px solid var(--art-card-border);
    border-radius: 8px;
    background: var(--art-main-bg-color);
  }

  .service-main {
    min-width: 0;
  }

  .service-name {
    color: var(--art-gray-900);
    font-size: 14px;
    font-weight: 600;
  }

  .service-desc {
    margin-top: 5px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .service-meta {
    display: flex;
    flex: 0 0 auto;
    flex-direction: column;
    align-items: flex-end;
    gap: 7px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  @media screen and (width <= 640px) {
    .service-port-item {
      align-items: flex-start;
      flex-direction: column;
    }

    .service-meta {
      align-items: flex-start;
    }
  }
</style>
