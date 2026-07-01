<template>
  <ElDrawer
    v-model="isDrawerVisible"
    :size="isMobile ? '100%' : '520px'"
    :with-header="false"
    class="tpot-assistant-drawer"
  >
    <div class="flex h-full flex-col">
      <header class="flex-cb border-b-d pb-4">
        <div class="flex-c gap-3">
          <ElAvatar :size="38" :src="aiAvatar" />
          <div>
            <div class="text-base font-medium">{{ t('assistant.title') }}</div>
            <div class="mt-1 flex-c gap-1.5">
              <span
                class="size-2 rounded-full"
                :class="serviceAvailable === false ? 'bg-danger/100' : 'bg-success/100'"
              />
              <span class="text-xs text-g-600">
                {{
                  serviceAvailable === false
                    ? t('assistant.offline')
                    : t('assistant.ready')
                }}
              </span>
            </div>
          </div>
        </div>
        <div class="flex-c gap-3">
          <ElButton text :disabled="isLoading" @click="clearConversation">
            {{ t('assistant.clear') }}
          </ElButton>
          <ElIcon class="c-p" :size="20" @click="closeChat">
            <Close />
          </ElIcon>
        </div>
      </header>

      <main ref="messageContainer" class="message-list flex-1 overflow-y-auto px-2 py-5">
        <div
          v-for="message in messages"
          :key="message.id"
          class="mb-6 flex w-full items-start gap-2"
          :class="message.role === 'user' ? 'flex-row-reverse' : 'flex-row'"
        >
          <ElAvatar
            :size="32"
            :src="message.role === 'user' ? meAvatar : aiAvatar"
            class="shrink-0"
          />
          <div
            class="flex max-w-[78%] flex-col"
            :class="message.role === 'user' ? 'items-end' : 'items-start'"
          >
            <div
              class="mb-1 flex gap-2 text-xs"
              :class="message.role === 'user' ? 'flex-row-reverse' : 'flex-row'"
            >
              <span class="font-medium">
                {{ message.role === 'user' ? t('assistant.you') : t('assistant.bot') }}
              </span>
              <span class="text-g-600">{{ formatTime(message.createdAt) }}</span>
            </div>
            <div
              class="message-content rounded-md px-3.5 py-2.5 text-sm leading-6 text-g-900"
              :class="[
                message.role === 'user' ? 'bg-theme/15' : 'bg-g-300/50',
                message.error ? 'assistant-error' : ''
              ]"
            >
              {{ message.content }}
            </div>
            <div v-if="message.sources?.length" class="mt-2 flex flex-wrap gap-1.5">
              <span class="text-xs text-g-600">{{ t('assistant.sources') }}:</span>
              <a
                v-for="source in message.sources"
                :key="source.path"
                :href="getSourceUrl(source.path)"
                target="_blank"
                rel="noopener noreferrer"
                class="source-link"
              >
                {{ source.label }}
              </a>
            </div>
            <div v-if="message.suggestions?.length" class="mt-2 flex flex-wrap gap-2">
              <ElButton
                v-for="suggestion in message.suggestions"
                :key="suggestion"
                size="small"
                plain
                :disabled="isLoading"
                @click="sendMessage(suggestion)"
              >
                {{ suggestion }}
              </ElButton>
            </div>
          </div>
        </div>

        <div v-if="isLoading" class="mb-6 flex items-start gap-2">
          <ElAvatar :size="32" :src="aiAvatar" />
          <div class="rounded-md bg-g-300/50 px-3.5 py-2.5 text-sm text-g-600">
            <ArtSvgIcon icon="ri:loader-4-line" class="mr-2 inline-block animate-spin" />
            {{ t('assistant.thinking') }}
          </div>
        </div>
      </main>

      <section class="border-t-d px-2 pt-4">
        <div class="mb-3">
          <div class="mb-2 text-xs text-g-600">{{ t('assistant.quickTitle') }}</div>
          <div class="flex flex-wrap gap-2">
            <ElButton
              v-for="prompt in quickPrompts"
              :key="prompt"
              size="small"
              plain
              :disabled="isLoading"
              @click="sendMessage(prompt)"
            >
              {{ prompt }}
            </ElButton>
          </div>
        </div>
        <ElInput
          v-model="messageText"
          type="textarea"
          :rows="3"
          :maxlength="2000"
          show-word-limit
          resize="none"
          :placeholder="t('assistant.placeholder')"
          :disabled="isLoading"
          @keydown.enter.exact.prevent="sendMessage()"
        />
        <div class="mt-3 flex justify-end">
          <ElButton
            type="primary"
            :loading="isLoading"
            :disabled="!messageText.trim()"
            class="min-w-20"
            @click="sendMessage()"
          >
            {{ t('assistant.send') }}
          </ElButton>
        </div>
      </section>
    </div>
  </ElDrawer>
</template>

<script setup lang="ts">
  import { Close } from '@element-plus/icons-vue'
  import { useI18n } from 'vue-i18n'
  import { fetchAssistantChat } from '@/api/tpot'
  import type { AssistantHistoryMessage, AssistantSource } from '@/types/tpot'
  import { mittBus } from '@/utils/sys'
  import meAvatar from '@/assets/images/avatar/avatar5.webp'
  import aiAvatar from '@/assets/images/avatar/avatar10.webp'

  defineOptions({ name: 'ArtChatWindow' })

  interface ChatMessage {
    id: string
    role: 'user' | 'assistant'
    content: string
    createdAt: string
    sources?: AssistantSource[]
    suggestions?: string[]
    error?: boolean
  }

  const MOBILE_BREAKPOINT = 640
  const STORAGE_KEY = 'tpot-ai-assistant'
  const MAX_MESSAGES = 50
  const MAX_HISTORY = 10

  const { t, locale } = useI18n()
  const { width } = useWindowSize()
  const isMobile = computed(() => width.value < MOBILE_BREAKPOINT)
  const isDrawerVisible = ref(false)
  const isLoading = ref(false)
  const serviceAvailable = ref<boolean | null>(null)
  const messageText = ref('')
  const messageContainer = ref<HTMLElement | null>(null)

  const createWelcomeMessage = (): ChatMessage => ({
    id: createId(),
    role: 'assistant',
    content: t('assistant.welcome'),
    createdAt: new Date().toISOString()
  })

  const loadMessages = (): ChatMessage[] => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
      if (Array.isArray(stored) && stored.length) return stored.slice(-MAX_MESSAGES)
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
    return [createWelcomeMessage()]
  }

  const messages = ref<ChatMessage[]>(loadMessages())

  const quickPrompts = computed(() => [
    t('assistant.quickAttacks'),
    t('assistant.quickCollector'),
    t('assistant.quickDatabase')
  ])

  watch(
    messages,
    (value) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value.slice(-MAX_MESSAGES)))
    },
    { deep: true }
  )

  function createId(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  }

  function formatTime(value: string): string {
    return new Intl.DateTimeFormat(locale.value, {
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(value))
  }

  function scrollToBottom(): void {
    nextTick(() => {
      if (messageContainer.value) {
        messageContainer.value.scrollTop = messageContainer.value.scrollHeight
      }
    })
  }

  function appendMessage(message: ChatMessage): void {
    messages.value = [...messages.value, message].slice(-MAX_MESSAGES)
    scrollToBottom()
  }

  function getHistory(): AssistantHistoryMessage[] {
    return messages.value
      .filter((message) => !message.error)
      .slice(-MAX_HISTORY)
      .map(({ role, content }) => ({ role, content }))
  }

  async function sendMessage(content?: string): Promise<void> {
    const text = (content ?? messageText.value).trim()
    if (!text || isLoading.value) return

    const history = getHistory()
    appendMessage({
      id: createId(),
      role: 'user',
      content: text,
      createdAt: new Date().toISOString()
    })
    messageText.value = ''
    isLoading.value = true

    try {
      const response = await fetchAssistantChat({
        message: text,
        locale: locale.value.startsWith('en') ? 'en' : 'zh',
        history
      })
      serviceAvailable.value = true
      appendMessage({
        id: createId(),
        role: 'assistant',
        content: response.answer,
        createdAt: response.generated_at || new Date().toISOString(),
        sources: response.sources,
        suggestions: response.suggestions
      })
    } catch {
      serviceAvailable.value = false
      appendMessage({
        id: createId(),
        role: 'assistant',
        content: t('assistant.error'),
        createdAt: new Date().toISOString(),
        error: true
      })
    } finally {
      isLoading.value = false
      scrollToBottom()
    }
  }

  function clearConversation(): void {
    serviceAvailable.value = null
    messages.value = [createWelcomeMessage()]
    localStorage.removeItem(STORAGE_KEY)
    scrollToBottom()
  }

  function getSourceUrl(path: string): string {
    if (/^https?:\/\//.test(path)) return path
    const configuredBase = String(import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '')
    const origin = configuredBase.endsWith('/api') ? configuredBase.slice(0, -4) : configuredBase
    return `${origin}${path.startsWith('/') ? path : `/${path}`}`
  }

  function openChat(): void {
    isDrawerVisible.value = true
    scrollToBottom()
  }

  function closeChat(): void {
    isDrawerVisible.value = false
  }

  onMounted(() => {
    mittBus.on('openChat', openChat)
  })

  onUnmounted(() => {
    mittBus.off('openChat', openChat)
  })
</script>

<style lang="scss" scoped>
  .message-list {
    scrollbar-width: thin;
  }

  .message-content {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .assistant-error {
    color: var(--el-color-danger);
    background: var(--el-color-danger-light-9);
  }

  .source-link {
    padding: 2px 7px;
    color: var(--main-color);
    font-size: 12px;
    background: color-mix(in srgb, var(--main-color) 10%, transparent);
    border-radius: 4px;
  }

  :global(.tpot-assistant-drawer .el-drawer__body) {
    padding: 20px;
  }
</style>
