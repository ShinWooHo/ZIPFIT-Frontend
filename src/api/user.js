import client from "./client";

// 회원가입 (POST /auth/signup, API 27)
// form: { email, password, name, maritalStatus, marriageDate, privacyAgreed }
export function signup(form) {
    return client.post('/auth/signup', form)
}

// 이메일 중복 확인 (GET /auth/check-email?email=..., API 28)
// 사용 가능: 200 EMAIL_AVAILABLE / 이미 가입됨: 409 DUPLICATE_EMAIL
export function checkEmail(email) {
    return client.get('/auth/check-email', { params: { email } })
}