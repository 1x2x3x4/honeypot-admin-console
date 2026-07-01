export function toAuthorizationHeader(token: string): string {
  if (!token) return ''
  return token.startsWith('Bearer ') ? token : `Bearer ${token}`
}
