import { beforeEach, describe, expect, it } from 'vitest'
import { createI18n } from 'vue-i18n'
import { getDefaultLanguage } from '@/locales/languagePreference'
import zhMessages from '@/locales/langs/zh.json'
import enMessages from '@/locales/langs/en.json'

describe('Admin i18n', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('switches notification text between Chinese and English', () => {
    const i18n = createI18n({
      legacy: false,
      locale: 'zh',
      messages: { zh: zhMessages, en: enMessages },
    })
    const locale = i18n.global.locale as { value: string }

    locale.value = 'zh'
    expect(i18n.global.t('notification.title')).toBe('安全运营通知中心')

    locale.value = 'en'
    expect(i18n.global.t('notification.title')).toBe('Security Operations Notification Center')
  })

  it('restores persisted language preference', () => {
    localStorage.setItem(
      'sys-v3.0.2-user',
      JSON.stringify({ language: 'en' }),
    )

    expect(getDefaultLanguage()).toBe('en')
  })

  it('keeps Chinese and English notification dictionaries in parity', async () => {
    const zh = (await import('@/locales/langs/zh.json')).default.notification
    const en = (await import('@/locales/langs/en.json')).default.notification

    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort())
  })

  it('keeps Chinese and English assistant dictionaries in parity', async () => {
    const zh = (await import('@/locales/langs/zh.json')).default.assistant
    const en = (await import('@/locales/langs/en.json')).default.assistant

    expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort())
  })
})
