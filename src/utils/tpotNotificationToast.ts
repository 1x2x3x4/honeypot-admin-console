import { ElNotification, type NotificationHandle } from 'element-plus'
import type { TpotNotificationItem } from '@/types/tpotNotification'

const TOAST_STYLE_ID = 'tpot-notification-title-toast-style'
const TOAST_VISIBLE_MS = 5000

type TranslateNotificationText = (
  key: string,
  params?: Record<string, string | number>
) => string

function ensureToastAnimationStyle() {
  if (typeof document === 'undefined' || document.getElementById(TOAST_STYLE_ID)) return

  const style = document.createElement('style')
  style.id = TOAST_STYLE_ID
  style.textContent = `
.tpot-notification-title-toast {
  cursor: pointer;
  animation:
    tpot-notification-title-toast-in 260ms cubic-bezier(0.2, 0.8, 0.2, 1),
    tpot-notification-title-toast-out 1.5s ease 3.5s forwards;
}

@keyframes tpot-notification-title-toast-in {
  from {
    opacity: 0;
    transform: translate3d(28px, 0, 0);
  }
  to {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
}

@keyframes tpot-notification-title-toast-out {
  from {
    opacity: 1;
    transform: translate3d(0, 0, 0);
  }
  to {
    opacity: 0;
    transform: translate3d(12px, 0, 0);
  }
}
`
  document.head.appendChild(style)
}

export function showNotificationTitleToast(
  item: TpotNotificationItem,
  translate: TranslateNotificationText
) {
  ensureToastAnimationStyle()

  let toast: NotificationHandle | null = null
  let closeTimer: number | null = null

  const closeToast = () => {
    if (closeTimer !== null) {
      window.clearTimeout(closeTimer)
      closeTimer = null
    }
    toast?.close()
  }

  toast = ElNotification({
    title: translate(item.title, item.params || {}),
    message: '',
    type: item.type,
    position: 'top-right',
    duration: 0,
    showClose: false,
    zIndex: 10000,
    customClass: 'tpot-notification-title-toast',
    onClick: closeToast
  })

  closeTimer = window.setTimeout(closeToast, TOAST_VISIBLE_MS)
}
