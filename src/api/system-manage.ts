import request from '@/utils/http'
import { AppRouteRecord } from '@/types/router'
import { routeModules } from '@/router/modules'

// 获取用户列表
export function fetchGetUserList(params: Api.SystemManage.UserSearchParams) {
  return request.get<Api.SystemManage.UserList>({
    url: '/api/user/list',
    params
  })
}

// 获取角色列表
export function fetchGetRoleList(params: Api.SystemManage.RoleSearchParams) {
  return request.get<Api.SystemManage.RoleList>({
    url: '/api/role/list',
    params
  })
}

// 获取菜单列表
export function fetchGetMenuList() {
  if (import.meta.env.VITE_ACCESS_MODE === 'frontend') {
    return Promise.resolve(normalizeMenuPaths(routeModules))
  }

  return request.get<AppRouteRecord[]>({
    url: '/api/v3/system/menus/simple'
  })
}

function normalizeMenuPaths(menuList: AppRouteRecord[], parentPath = ''): AppRouteRecord[] {
  return menuList.map((item) => {
    const fullPath = buildFullPath(item.path || '', parentPath)
    const children = item.children?.length
      ? normalizeMenuPaths(item.children, fullPath)
      : item.children

    return {
      ...item,
      path: fullPath,
      children
    }
  })
}

function buildFullPath(path: string, parentPath: string): string {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) {
    return path
  }
  if (!parentPath) return `/${path}`

  return `${parentPath.replace(/\/$/, '')}/${path.replace(/^\//, '')}`
}
