<template>
  <ElCard class="monitor-tabs" shadow="never">
    <ElRadioGroup :model-value="modelValue" @update:model-value="onChange">
      <ElRadioButton v-for="item in tabs" :key="item.value" :label="item.value">
        <span class="tab-label">
          <ArtSvgIcon :icon="item.icon" />
          {{ item.label }}
        </span>
      </ElRadioButton>
    </ElRadioGroup>
  </ElCard>
</template>

<script setup lang="ts">
  import { useI18n } from 'vue-i18n'
  import type { TpotMonitorObject } from '@/types/tpot'

  defineProps<{
    modelValue: TpotMonitorObject
  }>()

  const emit = defineEmits<{
    (event: 'update:modelValue', value: TpotMonitorObject): void
  }>()
  const { t } = useI18n()

  const tabs = computed<Array<{ label: string; value: TpotMonitorObject; icon: string }>>(() => [
    { label: t('tpot.resourceMonitor.server'), value: 'server', icon: 'ri:server-line' },
    { label: 'MySQL', value: 'mysql', icon: 'ri:database-line' },
    { label: t('tpot.resourceMonitor.collector'), value: 'collector', icon: 'ri:loop-left-line' }
  ])

  function onChange(value: string | number | boolean | undefined) {
    emit('update:modelValue', String(value || 'server') as TpotMonitorObject)
  }
</script>

<style scoped lang="scss">
  .monitor-tabs {
    border-radius: 8px;
  }

  .tab-label {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
</style>
