import { AppRouteRecord } from '@/types/router'
import { accountRoutes } from './account'
import { opsRoutes } from './ops'
import { securityRoutes } from './security'
import { systemRoutes } from './system'

/**
 * 导出所有模块化路由
 */
export const routeModules: AppRouteRecord[] = [
  securityRoutes,
  opsRoutes,
  systemRoutes,
  accountRoutes
]
