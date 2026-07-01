import { LanguageEnum } from '@/enums/appEnum'
import { StorageConfig } from '@/utils/storage/storage-config'
import { StorageKeyManager } from '@/utils/storage/storage-key-manager'

const storageKeyManager = new StorageKeyManager()

function isLanguage(value: unknown): value is LanguageEnum {
  return Object.values(LanguageEnum).includes(value as LanguageEnum)
}

export function getDefaultLanguage(): LanguageEnum {
  try {
    const storageKey = storageKeyManager.getStorageKey('user')
    const userStore = localStorage.getItem(storageKey)
    if (userStore) {
      const { language } = JSON.parse(userStore)
      if (isLanguage(language)) return language
    }
  } catch (error) {
    console.warn('[i18n] Failed to read versioned language preference:', error)
  }

  try {
    const version =
      localStorage.getItem(StorageConfig.VERSION_KEY) ||
      StorageConfig.CURRENT_VERSION
    const systemStorage = localStorage.getItem(
      StorageConfig.generateLegacyKey(version),
    )
    if (systemStorage) {
      const { user } = JSON.parse(systemStorage)
      if (isLanguage(user?.language)) return user.language
    }
  } catch (error) {
    console.warn('[i18n] Failed to read legacy language preference:', error)
  }

  return LanguageEnum.ZH
}
