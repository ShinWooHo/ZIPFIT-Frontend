import client from './client'

// 내 추가 정보 조회 (GET /users/me/profile, 명세서 32번)
// 아직 저장 안 했으면 data가 없어요 (응답에서 data 칸이 빠짐)
export function getProfile() {
    return client.get('/users/me/profile')
}

// 내 추가 정보 저장 (PUT /users/me/profile, 명세서 33번) - 8개를 통째로 덮어써요 (my 화면에서 써요)
export function saveProfile(profile) {
    return client.put('/users/me/profile', profile)
}