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

// 내 계정 정보 조회 (GET /users/me) - my 화면 '계정' 구역
// data: { email, name, maritalStatus, marriageDate } (이름은 비워 가입했으면 null, 혼인일은 기혼일 때만)
export function getMyAccount() {
    return client.get('/users/me')
}

// 내 계정 정보 수정 (PUT /users/me) - 이름 · 혼인 여부 · 혼인일 (이메일은 못 바꿈)
// form: { name, maritalStatus, marriageDate } → data: 바뀐 계정 정보 (조회와 같은 모양)
export function updateMyAccount(form) {
    return client.put('/users/me', form)
}

// 비밀번호 변경 (PUT /users/me/password)
// body: { currentPassword, newPassword } → 성공하면 서버가 모든 기기 로그인을 끊고 쿠키도 지워요
// 현재 비밀번호가 틀리면 400 CURRENT_PASSWORD_MISMATCH
export function changePassword(body) {
    return client.put('/users/me/password', body)
}

// 회원 탈퇴 (DELETE /users/me, 명세서 35번)
// 성공하면 서버가 회원 정보를 지우고 리프레시 토큰 쿠키도 지워요
export function withdraw() {
    return client.delete('/users/me')
}