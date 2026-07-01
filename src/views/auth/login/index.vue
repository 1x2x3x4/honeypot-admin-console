<!-- 登录页面 -->
<template>
  <div class="auth-login-page">
    <LoginLeftView class="auth-map-background" :background-src="loginReferenceBackground" hide-content />

    <div class="auth-content-layer">
      <AuthTopBar class="auth-top-bar" />

      <div class="auth-right-wrap">
        <div class="form">
          <h3 class="title">{{ $t('login.title') }}</h3>
          <p class="sub-title">{{ $t('login.subTitle') }}</p>
          <ElForm
            ref="formRef"
            :model="formData"
            :rules="rules"
            :key="formKey"
            style="margin-top: 33px"
            @keyup.enter="handleSubmit"
          >
            <ElFormItem prop="username">
              <ElInput
                v-model.trim="formData.username"
                class="custom-height"
                :placeholder="$t('login.placeholder.username')"
                autocomplete="username"
              >
                <template #prefix>
                  <ArtSvgIcon icon="ri:user-line" class="auth-input-icon" />
                </template>
              </ElInput>
            </ElFormItem>

            <ElFormItem prop="password">
              <ElInput
                v-model="formData.password"
                class="custom-height"
                :placeholder="$t('login.placeholder.password')"
                type="password"
                autocomplete="current-password"
                show-password
              >
                <template #prefix>
                  <ArtSvgIcon icon="ri:lock-line" class="auth-input-icon" />
                </template>
              </ElInput>
            </ElFormItem>

            <div class="relative pb-5 mt-6">
              <div
                class="relative z-[2] overflow-hidden select-none rounded-lg border border-transparent tad-300"
                :class="{ '!border-[#FF4E4F]': !sliderState.passing && sliderState.clicked }"
              >
                <ArtDragVerify
                  ref="dragVerify"
                  v-model:value="sliderState.passing"
                  :text="$t('login.sliderText')"
                  textColor="var(--art-gray-700)"
                  :successText="$t('login.sliderSuccessText')"
                  progressBarBg="var(--main-color)"
                  :background="isDark ? 'rgba(38, 39, 47, 0.78)' : 'rgba(245, 248, 255, 0.82)'"
                  handlerBg="rgba(255, 255, 255, 0.96)"
                />
              </div>
              <p
                v-show="!sliderState.passing && sliderState.clicked"
                class="absolute top-0 z-[1] px-px mt-2 text-xs text-[#f56c6c] tad-300"
                :class="{ 'translate-y-10': !sliderState.passing && sliderState.clicked }"
              >
                {{ $t('login.placeholder.slider') }}
              </p>
            </div>

            <div class="flex-cb mt-3 text-sm">
              <ElCheckbox v-model="formData.rememberAccount">
                {{ $t('login.rememberPwd') }}
              </ElCheckbox>
              <RouterLink class="text-theme" :to="{ name: 'ForgetPassword' }">
                {{ $t('login.forgetPwd') }}
              </RouterLink>
            </div>

            <div style="margin-top: 43px" @click.capture="markSliderAttempt">
              <button class="auth-login-button custom-height" type="button" :disabled="loading">
                <span>{{ $t('login.btnText') }}</span>
              </button>
            </div>

            <div class="mt-6 text-sm text-gray-600">
              <span>{{ $t('login.noAccount') }}</span>
              <RouterLink class="text-theme" :to="{ name: 'Register' }">
                {{ $t('login.register') }}
              </RouterLink>
            </div>
          </ElForm>
        </div>
      </div>

      <footer class="auth-login-footer">© 2024 蜜罐安全运营平台 ｜ 安全连接 · 智能洞察 · 主动防御</footer>
    </div>
  </div>
</template>

<script setup lang="ts">
  import AppConfig from '@/config'
  import { fetchGetUserInfo, fetchLogin } from '@/api/auth'
  import { useUserStore } from '@/store/modules/user'
  import { useSettingStore } from '@/store/modules/setting'
  import loginReferenceBackground from '@imgs/login/tpot-auth-reference-background.png'
  import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import { ElNotification, type FormInstance, type FormRules } from 'element-plus'

  defineOptions({ name: 'Login' })

  const REMEMBERED_ACCOUNT_KEY = 'tpot-auth-remembered-account'

  const settingStore = useSettingStore()
  const { isDark } = storeToRefs(settingStore)
  const { t, locale } = useI18n()
  const userStore = useUserStore()
  const router = useRouter()
  const route = useRoute()

  const formRef = ref<FormInstance>()
  const dragVerify = ref<{ reset: () => void }>()
  const formKey = ref(0)
  const loading = ref(false)
  const sliderState = reactive({
    passing: false,
    clicked: false
  })

  const formData = reactive({
    username: '',
    password: '',
    rememberAccount: true
  })

  const rules = computed<FormRules>(() => ({
    username: [{ required: true, message: t('login.placeholder.username'), trigger: 'blur' }],
    password: [{ required: true, message: t('login.placeholder.password'), trigger: 'blur' }]
  }))

  const getCredentialInputValues = () => {
    if (typeof document === 'undefined') {
      return { username: formData.username.trim(), password: formData.password }
    }
    const [usernameInput, passwordInput] = Array.from(
      document.querySelectorAll<HTMLInputElement>('.auth-right-wrap .el-input__inner')
    )
    return {
      username: (formData.username || usernameInput?.value || '').trim(),
      password: formData.password || passwordInput?.value || ''
    }
  }

  const syncCredentialInputValues = () => {
    const { username, password } = getCredentialInputValues()
    formData.username = username
    formData.password = password
  }

  const hasCredentialInput = () => {
    const { username, password } = getCredentialInputValues()
    return Boolean(username && password)
  }

  const markSliderAttempt = () => {
    sliderState.clicked = true
  }

  let cleanupLoginButtonClick: (() => void) | undefined

  const validateLoginForm = async () => {
    if (!formRef.value) return hasCredentialInput()
    await formRef.value.validate()
    return true
  }

  watch(locale, () => {
    formKey.value++
  })

  onMounted(async () => {
    const queryUsername =
      typeof route.query.username === 'string' ? route.query.username.trim() : ''
    formData.username = queryUsername

    await nextTick()
    const loginButton = document.querySelector<HTMLButtonElement>('.auth-login-button')
    if (loginButton) {
      const onClick = () => {
        markSliderAttempt()
        void handleSubmit()
      }
      loginButton.addEventListener('click', onClick)
      cleanupLoginButtonClick = () => loginButton.removeEventListener('click', onClick)
    }
  })

  onBeforeUnmount(() => {
    cleanupLoginButtonClick?.()
  })

  const handleSubmit = async () => {
    if (loading.value) return
    syncCredentialInputValues()
    if (!sliderState.passing && hasCredentialInput()) {
      sliderState.clicked = true
    }
    let tokenStored = false
    let shouldResetSlider = false

    try {
      const isValid = await validateLoginForm()
      if (!isValid) return

      if (!sliderState.passing) {
        sliderState.clicked = true
        return
      }

      loading.value = true
      shouldResetSlider = true
      const { token, refreshToken } = await fetchLogin({
        userName: formData.username,
        password: formData.password
      })
      if (!token) throw new Error('Login failed: no token received')

      if (formData.rememberAccount) {
        localStorage.setItem(REMEMBERED_ACCOUNT_KEY, formData.username)
      } else {
        localStorage.removeItem(REMEMBERED_ACCOUNT_KEY)
      }

      userStore.setToken(token, refreshToken)
      tokenStored = true
      const userInfo = await fetchGetUserInfo()
      userStore.setUserInfo(userInfo)
      showLoginSuccessNotice()

      const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
      await router.push(redirect.startsWith('/') ? redirect : '/system/user-center')
    } catch (error) {
      if (tokenStored) userStore.logOut()
      if (error instanceof Error && error.message.startsWith('Login failed:')) {
        ElMessage.error(t('login.error.noToken'))
      }
    } finally {
      loading.value = false
      if (shouldResetSlider) {
        sliderState.passing = false
        sliderState.clicked = false
        dragVerify.value?.reset()
      }
    }
  }

  const showLoginSuccessNotice = () => {
    ElNotification({
      title: t('login.success.title'),
      type: 'success',
      duration: 2500,
      zIndex: 10000,
      message: `${t('login.success.message')}, ${AppConfig.systemInfo.name}!`
    })
  }
</script>

<style>
  @import './style.css';
</style>
