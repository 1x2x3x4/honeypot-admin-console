import { AppRouteRecord } from '@/types/router'

export const securityRoutes: AppRouteRecord = {
  name: 'SecurityOperations',
  path: '/security',
  component: '/index/index',
  redirect: '/security/overview',
  meta: {
    title: 'tpot.menus.security',
    icon: 'ri:shield-keyhole-line',
    roles: ['R_SUPER', 'R_ADMIN', 'R_USER']
  },
  children: [
    {
      path: 'overview',
      name: 'SecurityOverview',
      component: '/security/overview',
      meta: {
        title: 'tpot.menus.securityOverview',
        keepAlive: false,
        fixedTab: true,
        roles: ['R_SUPER', 'R_ADMIN', 'R_USER']
      }
    },
    {
      path: 'attack-logs',
      name: 'AttackLogs',
      component: '/security/attack-logs',
      meta: {
        title: 'tpot.menus.attackLogs',
        keepAlive: true,
        roles: ['R_SUPER', 'R_ADMIN']
      }
    },
    {
      path: 'source-ips',
      name: 'SourceIps',
      component: '/security/source-ips',
      meta: {
        title: 'tpot.menus.sourceIps',
        keepAlive: true,
        roles: ['R_SUPER', 'R_ADMIN']
      }
    },
    {
      path: 'countries',
      name: 'Countries',
      component: '/security/countries',
      meta: {
        title: 'tpot.menus.countries',
        keepAlive: true,
        roles: ['R_SUPER', 'R_ADMIN']
      }
    },
    {
      path: 'service-types',
      name: 'ServiceTypes',
      component: '/security/service-types',
      meta: {
        title: 'tpot.menus.serviceTypes',
        keepAlive: true,
        roles: ['R_SUPER', 'R_ADMIN']
      }
    }
  ]
}
