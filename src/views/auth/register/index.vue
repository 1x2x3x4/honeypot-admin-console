<!-- 注册页面 -->
<template>
  <div class="auth-login-page auth-register-page">
    <LoginLeftView class="auth-map-background" :background-src="loginReferenceBackground" hide-content />

    <div class="auth-content-layer">
      <AuthTopBar class="auth-top-bar" />

      <div class="auth-right-wrap">
        <div class="form">
          <h3 class="title">{{ $t('register.title') }}</h3>
          <p class="sub-title">{{ $t('register.subTitle') }}</p>
          <ElForm
            ref="formRef"
            class="auth-register-form"
            :model="formData"
            :rules="rules"
            label-position="top"
            :key="formKey"
          >
            <ElFormItem prop="username">
              <ElInput
                v-model.trim="formData.username"
                class="custom-height"
                :placeholder="$t('register.placeholder.username')"
                autocomplete="username"
              >
                <template #prefix>
                  <ArtSvgIcon icon="ri:user-line" class="auth-input-icon" />
                </template>
              </ElInput>
            </ElFormItem>

            <ElFormItem prop="email">
              <ElInput
                v-model.trim="formData.email"
                class="custom-height"
                :placeholder="$t('register.placeholder.email')"
                autocomplete="email"
              >
                <template #prefix>
                  <ArtSvgIcon icon="ri:mail-line" class="auth-input-icon" />
                </template>
              </ElInput>
            </ElFormItem>

            <ElFormItem prop="password">
              <ElInput
                v-model="formData.password"
                class="custom-height"
                :placeholder="$t('register.placeholder.password')"
                type="password"
                autocomplete="new-password"
                show-password
              >
                <template #prefix>
                  <ArtSvgIcon icon="ri:lock-line" class="auth-input-icon" />
                </template>
              </ElInput>
            </ElFormItem>

            <ElFormItem prop="confirmPassword">
              <ElInput
                v-model="formData.confirmPassword"
                class="custom-height"
                :placeholder="$t('register.placeholder.confirmPassword')"
                type="password"
                autocomplete="new-password"
                show-password
                @keyup.enter="register"
              >
                <template #prefix>
                  <ArtSvgIcon icon="ri:shield-check-line" class="auth-input-icon" />
                </template>
              </ElInput>
            </ElFormItem>

            <ElFormItem prop="agreement">
              <ElCheckbox v-model="formData.agreement">
                {{ $t('register.agreeText') }}
                <span class="text-theme">{{ $t('register.privacyPolicy') }}</span>
              </ElCheckbox>
            </ElFormItem>

            <div style="margin-top: 20px">
              <button
                class="auth-login-button custom-height"
                type="button"
                :disabled="loading"
                @click="register"
              >
                <span>{{ $t('register.submitBtnText') }}</span>
              </button>
            </div>

            <div class="mt-5 text-sm text-g-600">
              <span>{{ $t('register.hasAccount') }}</span>
              <RouterLink class="text-theme" :to="{ name: 'Login' }">
                {{ $t('register.toLogin') }}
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
  import { fetchRegister } from '@/api/auth'
  import loginReferenceBackground from '@imgs/login/tpot-auth-reference-background.png'
  import { computed, reactive, ref, watch } from 'vue'
  import { useI18n } from 'vue-i18n'
  import type { FormInstance, FormRules } from 'element-plus'

  defineOptions({ name: 'Register' })

  interface RegisterForm {
    username: string
    email: string
    password: string
    confirmPassword: string
    agreement: boolean
  }

  const USERNAME_MIN_LENGTH = 3
  const USERNAME_MAX_LENGTH = 20
  const PASSWORD_MIN_LENGTH = 8

  const { t, locale } = useI18n()
  const router = useRouter()
  const formRef = ref<FormInstance>()
  const loading = ref(false)
  const formKey = ref(0)

  const formData = reactive<RegisterForm>({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreement: false
  })

  watch(locale, () => {
    formKey.value++
  })

  const validateConfirmPassword = (
    _rule: unknown,
    value: string,
    callback: (error?: Error) => void
  ) => {
    if (!value) {
      callback(new Error(t('register.rule.confirmPasswordRequired')))
    } else if (value !== formData.password) {
      callback(new Error(t('register.rule.passwordMismatch')))
    } else {
      callback()
    }
  }

  const validateAgreement = (
    _rule: unknown,
    value: boolean,
    callback: (error?: Error) => void
  ) => {
    callback(value ? undefined : new Error(t('register.rule.agreementRequired')))
  }

  const rules = computed<FormRules<RegisterForm>>(() => ({
    username: [
      { required: true, message: t('register.placeholder.username'), trigger: 'blur' },
      {
        min: USERNAME_MIN_LENGTH,
        max: USERNAME_MAX_LENGTH,
        message: t('register.rule.usernameLength'),
        trigger: 'blur'
      }
    ],
    email: [
      { required: true, message: t('register.placeholder.email'), trigger: 'blur' },
      { type: 'email', message: t('register.rule.emailInvalid'), trigger: 'blur' }
    ],
    password: [
      { required: true, message: t('register.placeholder.password'), trigger: 'blur' },
      { min: PASSWORD_MIN_LENGTH, message: t('register.rule.passwordLength'), trigger: 'blur' }
    ],
    confirmPassword: [{ validator: validateConfirmPassword, trigger: 'blur' }],
    agreement: [{ validator: validateAgreement, trigger: 'change' }]
  }))

  const register = async () => {
    if (!formRef.value || loading.value) return

    try {
      await formRef.value.validate()
      loading.value = true
      await fetchRegister({
        userName: formData.username,
        email: formData.email,
        password: formData.password
      })
      ElMessage.success(t('register.success'))
      await router.replace({
        name: 'Login',
        query: { username: formData.username }
      })
    } catch {
      // 表单和请求层会展示对应的校验或接口错误。
    } finally {
      loading.value = false
    }
  }
</script>

<style>
  @import '../login/style.css';
</style>
