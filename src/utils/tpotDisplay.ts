import i18n, { $t } from '@/locales'

const getCurrentLocale = () => {
  const locale = i18n.global.locale
  return typeof locale === 'string' ? locale : locale.value
}

const countryNameToCode: Record<string, string> = {
  azerbaijan: 'AZ',
  belgium: 'BE',
  brazil: 'BR',
  canada: 'CA',
  france: 'FR',
  germany: 'DE',
  romania: 'RO',
  singapore: 'SG',
  'united kingdom': 'GB',
  'united states': 'US',
  unknown: ''
}

const statusText: Record<string, string> = {
  blocked: 'tpot.display.status.blocked',
  failed: 'tpot.display.status.failed',
  successful: 'tpot.display.status.successful',
  connection: 'tpot.display.status.connection',
  unknown: 'tpot.display.status.unknown'
}

const actionText: Record<string, string> = {
  login: 'tpot.display.action.login',
  command: 'tpot.display.action.command',
  request: 'tpot.display.action.request',
  download: 'tpot.display.action.download',
  connection: 'tpot.display.action.connection',
  probe: 'tpot.display.action.probe',
  scan: 'tpot.display.action.scan',
  unknown: 'tpot.display.action.unknown'
}

const reputationText: Record<string, string> = {
  'known attacker': 'tpot.display.reputation.knownAttacker',
  bot: 'tpot.display.reputation.bot',
  crawler: 'tpot.display.reputation.crawler',
  scanner: 'tpot.display.reputation.scanner',
  unknown: 'tpot.display.reputation.unknown'
}

const resourceStatusText: Record<string, string> = {
  online: 'tpot.display.resourceStatus.online',
  running: 'tpot.display.resourceStatus.running',
  active: 'tpot.display.resourceStatus.active',
  connected: 'tpot.display.resourceStatus.connected',
  configured: 'tpot.display.resourceStatus.configured',
  warning: 'tpot.display.resourceStatus.warning',
  delayed: 'tpot.display.resourceStatus.delayed',
  stopped: 'tpot.display.resourceStatus.stopped',
  disabled: 'tpot.display.resourceStatus.disabled',
  manual: 'tpot.display.resourceStatus.manual',
  starting: 'tpot.display.resourceStatus.starting',
  waiting_for_ssh: 'tpot.display.resourceStatus.waitingForSsh',
  waiting_for_redis: 'tpot.display.resourceStatus.waitingForRedis',
  waiting_for_mysql: 'tpot.display.resourceStatus.waitingForMysql',
  duplicate_blocked: 'tpot.display.resourceStatus.duplicateBlocked',
  error: 'tpot.display.resourceStatus.error',
  offline: 'tpot.display.resourceStatus.offline',
  disconnected: 'tpot.display.resourceStatus.disconnected',
  unknown: 'tpot.display.resourceStatus.unknown',
  tunnel_required: 'tpot.display.resourceStatus.tunnelRequired'
}

export function getStatusText(value?: string) {
  return value ? (statusText[value] ? $t(statusText[value]) : value) : '-'
}

export function getActionText(value?: string) {
  return value ? (actionText[value] ? $t(actionText[value]) : value) : '-'
}

export function getReputationText(value?: string) {
  return value ? (reputationText[value] ? $t(reputationText[value]) : value) : '-'
}

export function getStatusTagType(value?: string) {
  if (value === 'blocked') return 'warning'
  if (value === 'successful' || value === 'connection') return 'success'
  if (value === 'failed') return 'danger'
  return 'info'
}

export function getReputationTagType(value?: string) {
  if (value === 'known attacker') return 'danger'
  if (value === 'bot' || value === 'scanner') return 'warning'
  if (value === 'crawler') return 'info'
  return 'info'
}

export function formatDateTime(value?: string) {
  if (!value) return '-'
  const timestamp = Date.parse(value)
  if (Number.isNaN(timestamp)) return value
  return new Date(timestamp).toLocaleString(getCurrentLocale() === 'en' ? 'en-US' : 'zh-CN', {
    hour12: false
  })
}

export function formatNumber(value?: number) {
  return new Intl.NumberFormat(getCurrentLocale() === 'en' ? 'en-US' : 'zh-CN').format(value ?? 0)
}

export function getDisplayCountry(countryCode?: string, fallback?: string) {
  const normalizedCode = countryCode?.trim().toUpperCase()
  if (normalizedCode && /^[A-Z]{2}$/.test(normalizedCode)) {
    try {
      const displayNames = new Intl.DisplayNames([getCurrentLocale() === 'en' ? 'en-US' : 'zh-CN'], {
        type: 'region'
      })
      return displayNames.of(normalizedCode) || fallback || normalizedCode
    } catch {
      return fallback || normalizedCode
    }
  }

  return fallback || '-'
}

export function getCountryCodeFromName(country?: string) {
  return countryNameToCode[country?.trim().toLowerCase() || ''] || ''
}

export function getDisplayCountryByName(country?: string) {
  const code = getCountryCodeFromName(country)
  return getDisplayCountry(code, country)
}

export function getCountryFlag(countryCode?: string, fallbackCountry?: string) {
  const normalizedCode = countryCode?.trim().toUpperCase() || getCountryCodeFromName(fallbackCountry)
  if (!/^[A-Z]{2}$/.test(normalizedCode)) return ''
  return String.fromCodePoint(
    ...normalizedCode.split('').map((char) => 0x1f1e6 + char.charCodeAt(0) - 65)
  )
}

export function getHoneypotText(value?: string) {
  if (!value) return '-'
  if (value.toLowerCase() === 'honeypots') return getCurrentLocale() === 'en' ? 'Honeypots' : '蜜罐'
  return value
}

export function formatPercent(value?: number | null) {
  if (value === null || value === undefined) return $t('tpot.common.unavailable')
  return `${Math.round(value)}%`
}

export function formatNullable(value?: string | number | null) {
  if (value === null || value === undefined || value === '') return $t('tpot.common.unavailable')
  return String(value)
}

export function joinList(values?: Array<string | number>) {
  if (!values?.length) return '-'
  return values.join(getCurrentLocale() === 'en' ? ', ' : '、')
}

export function getCollectorStatusText(status: string) {
  return resourceStatusText[status] ? $t(resourceStatusText[status]) : status
}

export function getCollectorStatusType(status: string) {
  if (status === 'active' || status === 'running') return 'success'
  if (status === 'starting' || status === 'manual') return 'primary'
  if (status === 'delayed' || status.startsWith('waiting_for') || status === 'duplicate_blocked') return 'warning'
  if (status === 'stopped' || status === 'disabled' || status === 'error') return 'danger'
  return 'info'
}

export function getResourceStatusText(status?: string) {
  if (!status) return $t('tpot.display.resourceStatus.unknown')
  return resourceStatusText[status] ? $t(resourceStatusText[status]) : status
}

export function getResourceStatusType(status?: string) {
  if (status === 'online' || status === 'running' || status === 'active' || status === 'connected') {
    return 'success'
  }
  if (status === 'configured' || status === 'tunnel_required' || status === 'starting' || status === 'manual') return 'primary'
  if (status === 'warning' || status === 'delayed' || status?.startsWith('waiting_for') || status === 'duplicate_blocked') return 'warning'
  if (status === 'offline' || status === 'disconnected' || status === 'stopped' || status === 'disabled' || status === 'error') return 'danger'
  return 'info'
}

export function getResourceToneClass(status?: string) {
  const tagType = getResourceStatusType(status)
  return `tone-${tagType}`
}
