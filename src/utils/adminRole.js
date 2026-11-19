// JWT의 role은 메뉴 표시와 화면 안내에만 사용하고 API 권한은 백엔드가 검사한다.
export function hasAdminRole(accessToken) {
    if (!accessToken) return false
    try {
        const payload = accessToken.split('.')[1]
        const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
        return JSON.parse(atob(base64)).role === 'ADMIN'
    } catch {
        return false
    }
}
