<template>
  <div
    v-show="visible"
    class="art-notification-panel art-card-sm !shadow-xl"
    :style="{
      transform: show ? 'translateX(0)' : 'translateX(24px)',
      opacity: show ? 1 : 0
    }"
    @click.stop
  >
    <div class="notification-header">
      <div>
        <div class="notification-title">{{ t('notification.title') }}</div>
        <div class="notification-unread">
          {{ t('notification.unread', { count: unreadCount }) }}
        </div>
      </div>
      <button
        type="button"
        class="mark-all-button"
        :disabled="unreadCount === 0"
        @click="notificationStore.markAllRead"
      >
        {{ t('notification.markAllRead') }}
      </button>
    </div>

    <div v-if="items.length" class="notification-list">
      <button
        v-for="item in localizedItems"
        :key="item.id"
        type="button"
        class="notification-item"
        :class="{ unread: !item.read }"
        @click="openNotification(item.id, item.actionRoute)"
      >
        <span class="notification-icon" :class="`type-${item.type}`">
          <ArtSvgIcon :icon="getNotificationIcon(item.type)" />
        </span>
        <span class="notification-content">
          <span class="notification-item-head">
            <strong>{{ item.localizedTitle }}</strong>
            <span v-if="!item.read" class="unread-dot"></span>
          </span>
          <span class="notification-message">{{ item.localizedMessage }}</span>
          <span class="notification-meta">
            {{ t(`notification.source.${item.source}`) }} · {{ item.localizedTime }}
          </span>
        </span>
      </button>
    </div>

    <div v-else class="notification-empty">
      <ArtSvgIcon icon="system-uicons:inbox" />
      <span>{{ t('notification.empty') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { useRouter } from 'vue-router'
  import { storeToRefs } from 'pinia'
  import { useTpotNotificationStore } from '@/store/modules/tpotNotification'
  import type { TpotNotificationType } from '@/types/tpotNotification'

  defineOptions({ name: 'ArtNotification' })

  const props = defineProps<{
    value: boolean
  }>()

  const emit = defineEmits<{
    'update:value': [value: boolean]
  }>()

  const { t, locale } = useI18n()
  const router = useRouter()
  const notificationStore = useTpotNotificationStore()
  const { items, unreadCount } = storeToRefs(notificationStore)
  const show = ref(false)
  const visible = ref(false)
  let hideTimer: number | null = null

  const localizedItems = computed(() =>
    items.value.map((item) => ({
      ...item,
      localizedTitle: t(item.title, item.params || {}),
      localizedMessage: t(item.message, item.params || {}),
      localizedTime: new Intl.DateTimeFormat(locale.value === 'en' ? 'en-US' : 'zh-CN', {
        dateStyle: 'short',
        timeStyle: 'medium',
        hour12: false
      }).format(new Date(item.createdAt))
    }))
  )

  function clearHideTimer() {
    if (hideTimer === null) return
    window.clearTimeout(hideTimer)
    hideTimer = null
  }

  function setVisible(open: boolean) {
    clearHideTimer()
    if (open) {
      visible.value = true
      window.requestAnimationFrame(() => {
        show.value = true
      })
      return
    }

    show.value = false
    hideTimer = window.setTimeout(() => {
      visible.value = false
      hideTimer = null
    }, 200)
  }

  function getNotificationIcon(type: TpotNotificationType): string {
    const icons: Record<TpotNotificationType, string> = {
      info: 'ri:information-line',
      success: 'ri:checkbox-circle-line',
      warning: 'ri:alert-line',
      error: 'ri:error-warning-line'
    }
    return icons[type]
  }

  async function openNotification(id: string, actionRoute?: string) {
    notificationStore.markRead(id)
    if (!actionRoute) return
    emit('update:value', false)
    await router.push(actionRoute)
  }

  watch(
    () => props.value,
    (open) => setVisible(open),
    { immediate: true }
  )

  onBeforeUnmount(clearHideTimer)
</script>

<style scoped lang="scss">
  .art-notification-panel {
    position: absolute;
    top: 58px;
    right: 20px;
    z-index: 20;
    width: 342px;
    max-height: min(504px, calc(100vh - 80px));
    overflow: hidden;
    transform-origin: top right;
    transition:
      opacity 0.22s ease,
      transform 0.22s ease;
  }

  .notification-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    padding: 14px;
    border-bottom: 1px solid var(--art-card-border);
  }

  .notification-title {
    color: var(--art-gray-900);
    font-size: 15px;
    font-weight: 600;
  }

  .notification-unread {
    margin-top: 4px;
    color: var(--art-gray-500);
    font-size: 12px;
  }

  .mark-all-button {
    padding: 5px 7px;
    color: var(--el-color-primary);
    font-size: 12px;
    border-radius: 6px;
    transition: background-color 0.2s ease;
  }

  .mark-all-button:hover:not(:disabled) {
    background: var(--el-color-primary-light-9);
  }

  .mark-all-button:disabled {
    color: var(--art-gray-400);
    cursor: not-allowed;
  }

  .notification-list {
    max-height: 414px;
    overflow-y: auto;
  }

  .notification-item {
    display: flex;
    width: 100%;
    gap: 11px;
    padding: 13px 14px;
    text-align: left;
    border-bottom: 1px solid var(--art-card-border);
    transition: background-color 0.2s ease;
  }

  .notification-item:hover,
  .notification-item.unread {
    background: var(--el-color-primary-light-9);
  }

  .notification-item:last-child {
    border-bottom: 0;
  }

  .notification-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    flex: 0 0 32px;
    font-size: 16px;
    border-radius: 8px;
  }

  .type-info {
    color: var(--el-color-info);
    background: var(--el-color-info-light-9);
  }

  .type-success {
    color: var(--el-color-success);
    background: var(--el-color-success-light-9);
  }

  .type-warning {
    color: var(--el-color-warning);
    background: var(--el-color-warning-light-9);
  }

  .type-error {
    color: var(--el-color-danger);
    background: var(--el-color-danger-light-9);
  }

  .notification-content,
  .notification-item-head,
  .notification-message,
  .notification-meta {
    display: block;
  }

  .notification-content {
    min-width: 0;
    flex: 1;
  }

  .notification-item-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    color: var(--art-gray-900);
    font-size: 12px;
  }

  .unread-dot {
    width: 7px;
    height: 7px;
    flex: 0 0 7px;
    background: var(--el-color-danger);
    border-radius: 50%;
  }

  .notification-message {
    margin-top: 4px;
    color: var(--art-gray-600);
    font-size: 12px;
    line-height: 1.6;
  }

  .notification-meta {
    margin-top: 6px;
    color: var(--art-gray-400);
    font-size: 11px;
  }

  .notification-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    gap: 10px;
    min-height: 216px;
    color: var(--art-gray-500);
    font-size: 13px;
  }

  .notification-empty :deep(.art-svg-icon) {
    font-size: 43px;
  }

  @media screen and (width <= 640px) {
    .art-notification-panel {
      top: 65px;
      right: 0;
      width: 100%;
      max-height: 80vh;
    }
  }
</style>
