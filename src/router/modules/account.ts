import { AppRouteRecord } from '@/types/router'

export const accountRoutes: AppRouteRecord = {
  path: '/system/user-center',
  name: 'UserCenter',
  component: '/system/user-center',
  meta: {
    title: 'menus.system.userCenter',
    isHide: true,
    isHideTab: true,
    keepAlive: true,
    roles: ['R_SUPER', 'R_ADMIN', 'R_USER']
  }
}
