import client from "./client";

// 알림 설정 조회 (GET /users/me/notification-setting, API 36)
// 응답 data: { newNoticeYn, recommendYn, channel, contact, consentAt }
export function getNotificationSetting() {
    return client.get('/users/me/notification-setting')
}

// 알림 설정 수정 (PUT /users/me/notification-setting, API 37)
// 요청: { newNoticeYn, recommendYn } (안 보낸 칸은 서버가 그대로 둬요)
export function updateNotificationSetting(setting) {
    return client.put('/users/me/notification-setting', setting)
}

// 관심 조건 조회 (GET /users/me/notification-interests, API 38)
// 응답 data: [{ interestId, region, supplyType }] - 한 줄에 지역이나 유형 하나만 들어 있어요
export function getInterests() {
    return client.get('/users/me/notification-interests')
}

// 관심 조건 등록 (POST /users/me/notification-interests, API 39)
// 요청: { region: '서울' } 또는 { supplyType: '행복주택' } - 둘 중 하나만 보내요
export function addInterest(interest) {
    return client.post('/users/me/notification-interests', interest)
}

// 관심 조건 삭제 (DELETE /users/me/notification-interests/{interestId}, API 40)
export function deleteInterest(interestId) {
    return client.delete(`/users/me/notification-interests/${interestId}`)
}