import client from "./client";

// 알림 동의 상태 조회 (GET /api/user/notification-preferences)
// 응답: { newJobAlert, recommendedJobAlert }
export function getNotificationPreferences() {
    return client.get('/api/user/notification-preferences')
}

// 알림 동의 상태 저장 (PUT /api/user/notification-preferences)
// 요청: { newJobAlert, recommendedJobAlert }
export function updateNotificationPreferences(preferences) {
    return client.put('/api/user/notification-preferences', preferences)
}
