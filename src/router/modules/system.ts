import { AppRouteRecord } from '@/types/router'

export const systemRoutes: AppRouteRecord = {
  path: '/system',
  name: 'System',
  component: '/index/index',
  meta: {
    title: 'menus.system.title',
    icon: 'ri:user-3-line',
    roles: ['R_SUPER']
  },
  children: [
    {
      path: 'user',
      name: 'User',
      component: '/system/user',
      meta: {
        title: 'menus.system.user',
        keepAlive: true,
        roles: ['R_SUPER'],
        authList: [
          { title: '查看用户', authMark: 'system:user:list' },
          { title: '新增用户', authMark: 'system:user:create' },
          { title: '编辑用户', authMark: 'system:user:update' },
          { title: '删除用户', authMark: 'system:user:delete' }
        ]
      }
    },
    {
      path: 'role',
      name: 'Role',
      component: '/system/role',
      meta: {
        title: 'menus.system.role',
        keepAlive: true,
        roles: ['R_SUPER'],
        authList: [
          { title: '查看角色', authMark: 'system:role:list' },
          { title: '新增角色', authMark: 'system:role:create' },
          { title: '编辑角色', authMark: 'system:role:update' },
          { title: '删除角色', authMark: 'system:role:delete' },
          { title: '配置角色权限', authMark: 'system:role:permissions' }
        ]
      }
    },
    {
      path: 'user-center',
      name: 'UserCenter',
      component: '/system/user-center',
      meta: {
        title: 'menus.system.userCenter',
        isHide: true,
        keepAlive: true,
        isHideTab: true,
        roles: ['R_SUPER', 'R_ADMIN', 'R_USER']
      }
    },
    {
      path: 'menu',
      name: 'Menus',
      component: '/system/menu',
      meta: {
        title: 'menus.system.menu',
        keepAlive: true,
        roles: ['R_SUPER'],
        authList: [
          { title: '查看菜单', authMark: 'system:menu:list' },
          { title: '新增菜单', authMark: 'system:menu:create' },
          { title: '编辑菜单', authMark: 'system:menu:update' },
          { title: '删除菜单', authMark: 'system:menu:delete' }
        ]
      }
    }
  ]
}
