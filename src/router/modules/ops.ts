import { AppRouteRecord } from '@/types/router'

export const opsRoutes: AppRouteRecord = {
  name: 'SystemOperations',
  path: '/ops',
  component: '/index/index',
  redirect: '/ops/system-info',
  meta: {
    title: 'tpot.menus.ops',
    icon: 'ri:server-line',
    roles: ['R_SUPER', 'R_ADMIN']
  },
  children: [
    {
      path: 'system-info',
      name: 'SystemInfo',
      component: '/ops/system-info',
      meta: {
        title: 'tpot.menus.systemInfo',
        keepAlive: true
      }
    },
    {
      path: 'resource-monitor',
      name: 'ResourceMonitor',
      component: '/ops/resource-monitor',
      meta: {
        title: 'tpot.menus.resourceMonitor',
        keepAlive: true
      }
    },
    {
      path: 'collector-status',
      name: 'CollectorStatus',
      component: '/ops/collector-status',
      meta: {
        title: 'tpot.menus.collectorStatus',
        keepAlive: true
      }
    }
  ]
}
