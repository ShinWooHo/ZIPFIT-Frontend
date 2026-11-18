import client from "./client";

// 알림 설정 조회 (GET /users/me/notification-setting, API 35)
// 응답 data: { newNoticeYn, recommendYn, channel, contact, consentAt }
export function getNotificationSetting() {
    return client.get('/users/me/notification-setting')
}

// 알림 설정 수정 (PUT /users/me/notification-setting, API 36)
// 요청: { newNoticeYn, recommendYn } (안 보낸 칸은 서버가 그대로 둬요)
export function updateNotificationSetting(setting) {
    return client.put('/users/me/notification-setting', setting)
}