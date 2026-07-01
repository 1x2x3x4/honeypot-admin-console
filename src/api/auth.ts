import request from '@/utils/http'

/**
 * 登录
 */
export function fetchLogin(params: Api.Auth.LoginParams) {
  return request.post<Api.Auth.LoginResponse>({
    url: '/api/auth/login',
    params
  })
}

/**
 * 注册
 */
export function fetchRegister(params: Api.Auth.RegisterParams) {
  return request.post<Api.Auth.UserInfo>({
    url: '/api/auth/register',
    params
  })
}

/**
 * 获取当前用户信息
 */
export function fetchGetUserInfo() {
  return request.get<Api.Auth.UserInfo>({
    url: '/api/user/info',
    showErrorMessage: false
  })
}

/**
 * 更新当前用户资料
 */
export function fetchUpdateUserProfile(params: Api.Auth.ProfileUpdateParams) {
  return request.put<Api.Auth.UserInfo>({
    url: '/api/user/profile',
    params
  })
}
