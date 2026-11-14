import client from "./client";

// 로그인 (POST /auth/login, API 29)
// 성공: data = { accessToken, expiresIn } + 리프레시 토큰은 HttpOnly 쿠키로 옴
// 실패: 401 LOGIN_FAILED (이메일이 없거나 비밀번호 틀림)
export function login(email, password) {
    return client.post('/auth/login', { email, password })
}

// 토큰 재발급 (POST /auth/refresh, API 30)
// 본문 없이 보내면 브라우저가 refresh_token 쿠키를 알아서 붙임
// skipAuthRefresh: 이 요청이 실패해도 다시 재발급을 시도하지 않게 하는 표시 (무한 방복 방지)
export function refresh() {
    return client.post('/auth/refresh', null, { skipAuthRefresh: true })
}

// 로그아웃 (POST /auth/logout, API 31)
// 본문 없이 보내면 브라우저가 refresh_token 쿠키를 알아서 붙임
// 서버가 DB의 리프레시 토큰을 지우고, 응답으로 쿠키도 지워 줌
// skipAuthRefresh: 로그아웃하는데 토큰 재발급을 시도할 필요가 없어서
export function logout() {
    return client.post('/auth/logout', null, { skipAuthRefresh: true })
}