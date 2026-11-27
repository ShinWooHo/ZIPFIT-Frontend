import client from './client'

// 18 질문 보내기 (POST /chatbot/messages, 담당 B)
export function sendChatMessage(request) {
    return client.post('/chatbot/messages', request)
}

// ---- 아래 3개는 챗봇 대화 기록 API (담당 D 김하은) ----
// 화면은 아래 응답 모양에 맞춰 만들었어요. API를 만들 때 이 모양으로 맞춰 주세요.
// 대화 종류(conversationType)는 DB chat_session 값 그대로: NOTICE(공고 질문) / INPUT_HELP(입력 도움)
// 남의 대화나 없는 대화는 18번과 같은 CHAT_SESSION_NOT_FOUND(404)

// 19 대화 목록 (GET /chatbot/sessions) — 최근에 말한 대화가 위로
// data: [{ sessionId, conversationType, noticeId, noticeTitle, lastMessage(마지막 메시지 앞부분), lastMessageAt }]
export function getChatSessions() {
    return client.get('/chatbot/sessions')
}

// 20 대화 내역 (GET /chatbot/sessions/{sessionId}/messages) — 오래된 메시지가 위로
// data: { sessionId, conversationType, noticeId, noticeTitle, messages: [{ messageId, role(user/assistant), content, createdAt }] }
export function getChatMessages(sessionId) {
    return client.get(`/chatbot/sessions/${sessionId}/messages`)
}

// 21 대화 삭제 (DELETE /chatbot/sessions/{sessionId}) — 메시지는 DB에서 같이 지워져요
export function deleteChatSession(sessionId) {
    return client.delete(`/chatbot/sessions/${sessionId}`)
}
