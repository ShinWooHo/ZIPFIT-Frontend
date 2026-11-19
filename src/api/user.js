import client from "./client";

// 회원가입 (POST /auth/signup, 명세서 28번)
// form: { email, password, name, maritalStatus, marriageDate, privacyAgreed, notificationAgreed }
export function signup(form) {
    return client.post('/auth/signup', form)
}

// 이메일 중복 확인 (GET /auth/check-email?email=..., 명세서 29번)
// 사용 가능: 200 EMAIL_AVAILABLE / 이미 가입됨: 409 DUPLICATE_EMAIL
export function checkEmail(email) {
    return client.get('/auth/check-email', { params: { email } })
}

// 회원 탈퇴 (DELETE /users/me, 명세서 35번)
// 성공하면 서버가 회원 정보를 지우고 리프레시 토큰 쿠키도 지워요
export function withdraw() {
    return client.delete('/users/me')
}