<template>
  <div class="w-full h-full p-0 bg-transparent border-none shadow-none">
    <div class="relative flex-b mt-2.5 max-md:block max-md:mt-1">
      <div class="w-112 mr-5 max-md:w-full max-md:mr-0">
        <div class="art-card-sm relative p-9 pb-6 overflow-hidden text-center">
          <img class="absolute top-0 left-0 w-full h-50 object-cover" src="@imgs/user/bg.webp" />
          <img
            class="relative z-10 w-20 h-20 mt-30 mx-auto object-cover border-2 border-white rounded-full"
            src="@imgs/user/avatar.webp"
            alt="用户头像"
          />
          <h2 class="mt-5 text-xl font-normal">{{ displayName }}</h2>
          <p class="mt-5 text-sm">{{ form.bio || '暂无个人介绍' }}</p>

          <div class="w-75 mx-auto mt-7.5 text-left">
            <div class="mt-2.5">
              <ArtSvgIcon icon="ri:mail-line" class="text-g-700" />
              <span class="ml-2 text-sm">{{ userInfo.email || '未设置邮箱' }}</span>
            </div>
            <div class="mt-2.5">
              <ArtSvgIcon icon="ri:user-3-line" class="text-g-700" />
              <span class="ml-2 text-sm">{{ userInfo.roleName || roleText }}</span>
            </div>
            <div class="mt-2.5">
              <ArtSvgIcon icon="ri:map-pin-line" class="text-g-700" />
              <span class="ml-2 text-sm">{{ form.address || '未设置地址' }}</span>
            </div>
            <div class="mt-2.5">
              <ArtSvgIcon icon="ri:building-line" class="text-g-700" />
              <span class="ml-2 text-sm">{{ form.organization || '未设置组织' }}</span>
            </div>
          </div>

          <div class="mt-10">
            <h3 class="text-sm font-medium">标签</h3>
            <div class="flex flex-wrap justify-center mt-3.5">
              <div
                v-for="item in tagList"
                :key="item"
                class="py-1 px-1.5 mr-2.5 mb-2.5 text-xs border border-g-300 rounded"
              >
                {{ item }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex-1 overflow-hidden max-md:w-full max-md:mt-3.5">
        <div class="art-card-sm">
          <h1 class="p-4 text-xl font-normal border-b border-g-300">基本设置</h1>

          <ElForm
            ref="ruleFormRef"
            :model="form"
            :rules="rules"
            class="box-border p-5 [&>.el-row_.el-form-item]:w-[calc(50%-10px)] [&>.el-row_.el-input]:w-full [&>.el-row_.el-select]:w-full"
            label-width="86px"
            label-position="top"
          >
            <ElRow>
              <ElFormItem label="姓名" prop="realName">
                <ElInput v-model="form.realName" :disabled="!isEdit" />
              </ElFormItem>
              <ElFormItem label="性别" prop="gender" class="ml-5">
                <ElSelect v-model="form.gender" placeholder="请选择" :disabled="!isEdit">
                  <ElOption
                    v-for="item in genderOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </ElSelect>
              </ElFormItem>
            </ElRow>

            <ElRow>
              <ElFormItem label="昵称" prop="nickName">
                <ElInput v-model="form.nickName" :disabled="!isEdit" />
              </ElFormItem>
              <ElFormItem label="邮箱" prop="email" class="ml-5">
                <ElInput v-model="form.email" disabled />
              </ElFormItem>
            </ElRow>

            <ElRow>
              <ElFormItem label="手机" prop="phone">
                <ElInput v-model="form.phone" :disabled="!isEdit" />
              </ElFormItem>
              <ElFormItem label="职位" prop="title" class="ml-5">
                <ElInput v-model="form.title" :disabled="!isEdit" />
              </ElFormItem>
            </ElRow>

            <ElRow>
              <ElFormItem label="组织" prop="organization">
                <ElInput v-model="form.organization" :disabled="!isEdit" />
              </ElFormItem>
              <ElFormItem label="地址" prop="address" class="ml-5">
                <ElInput v-model="form.address" :disabled="!isEdit" />
              </ElFormItem>
            </ElRow>

            <ElFormItem label="个人介绍" prop="bio">
              <ElInput type="textarea" :rows="4" v-model="form.bio" :disabled="!isEdit" />
            </ElFormItem>

            <ElFormItem label="标签" prop="tagsText">
              <ElInput
                v-model="form.tagsText"
                :disabled="!isEdit"
                placeholder="多个标签用逗号分隔"
              />
            </ElFormItem>

            <div class="flex-c justify-end [&_.el-button]:!w-27.5">
              <ElButton v-if="isEdit" class="w-22.5" v-ripple @click="cancelEdit">取消</ElButton>
              <ElButton type="primary" class="w-22.5" :loading="saving" v-ripple @click="edit">
                {{ isEdit ? '保存' : '编辑' }}
              </ElButton>
            </div>
          </ElForm>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { fetchGetUserInfo, fetchUpdateUserProfile } from '@/api/auth'
  import { useUserStore } from '@/store/modules/user'
  import type { FormInstance, FormRules } from 'element-plus'

  defineOptions({ name: 'UserCenter' })

  const userStore = useUserStore()
  const userInfo = computed(() => userStore.getUserInfo)
  const isEdit = ref(false)
  const saving = ref(false)
  const ruleFormRef = ref<FormInstance>()

  const form = reactive({
    realName: '',
    nickName: '',
    email: '',
    phone: '',
    address: '',
    gender: 'unknown',
    title: '',
    organization: '',
    bio: '',
    tagsText: ''
  })

  const rules = reactive<FormRules>({
    realName: [
      { required: true, message: '请输入姓名', trigger: 'blur' },
      { min: 1, max: 64, message: '长度在 1 到 64 个字符', trigger: 'blur' }
    ],
    nickName: [
      { required: true, message: '请输入昵称', trigger: 'blur' },
      { min: 1, max: 64, message: '长度在 1 到 64 个字符', trigger: 'blur' }
    ],
    phone: [{ max: 32, message: '长度不能超过 32 个字符', trigger: 'blur' }],
    address: [{ max: 255, message: '长度不能超过 255 个字符', trigger: 'blur' }],
    title: [{ max: 64, message: '长度不能超过 64 个字符', trigger: 'blur' }],
    organization: [{ max: 128, message: '长度不能超过 128 个字符', trigger: 'blur' }],
    bio: [{ max: 1000, message: '长度不能超过 1000 个字符', trigger: 'blur' }]
  })

  const genderOptions = [
    { value: 'male', label: '男' },
    { value: 'female', label: '女' },
    { value: 'unknown', label: '未设置' }
  ]

  const roleText = computed(() => {
    const role = userInfo.value.roles?.[0]
    if (role === 'R_SUPER') return '超级管理员'
    if (role === 'R_ADMIN') return '普通管理员'
    return '普通用户'
  })

  const displayName = computed(
    () => form.realName || form.nickName || userInfo.value.userName || '未命名用户'
  )
  const tagList = computed(() => parseTags(form.tagsText))

  function parseTags(value: string): string[] {
    return value
      .split(/[,，]/)
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 12)
  }

  function syncForm(info: Partial<Api.Auth.UserInfo>) {
    form.realName = info.realName || info.userName || ''
    form.nickName = info.nickName || info.userName || ''
    form.email = info.email || ''
    form.phone = info.phone || ''
    form.address = info.address || ''
    form.gender = info.gender || 'unknown'
    form.title = info.title || info.roleName || roleText.value
    form.organization = info.organization || 'Honeypot Security Operations'
    form.bio = info.bio || ''
    form.tagsText = (info.tags || []).join('，')
  }

  async function reloadProfile() {
    const info = await fetchGetUserInfo()
    userStore.setUserInfo(info)
    syncForm(info)
  }

  onMounted(() => {
    syncForm(userInfo.value)
    reloadProfile()
  })

  const cancelEdit = () => {
    syncForm(userInfo.value)
    isEdit.value = false
  }

  const edit = async () => {
    if (!isEdit.value) {
      isEdit.value = true
      return
    }
    if (!ruleFormRef.value) return

    await ruleFormRef.value.validate()
    saving.value = true
    try {
      const info = await fetchUpdateUserProfile({
        realName: form.realName,
        nickName: form.nickName,
        gender: form.gender,
        phone: form.phone,
        address: form.address,
        title: form.title,
        organization: form.organization,
        bio: form.bio,
        tags: parseTags(form.tagsText)
      })
      userStore.setUserInfo(info)
      syncForm(info)
      isEdit.value = false
      ElMessage.success('保存成功')
    } finally {
      saving.value = false
    }
  }
</script>
