import { mockAnswer } from '../mocks/chatbot'
import { getProfile } from './profile'

// 챗봇 (명세서 17~20번, 담당 B) — 챗봇 API가 아직 없어서 예시로 동작해요
// 챗봇 API가 생기면 이 파일 안만 실제 호출(client.post('/chatbot/messages', ...) 등)로 바꿔요

// 챗봇 이용 동의: DB(users.chat_consent_at)에 칸은 있는데 조회·동의 API가 아직 없어요
// 그래서 지금은 앱을 켜 둔 동안만 기억해요 (새로고침하면 다시 물어봐요)
let agreed = false

// 동의했는지
export async function getChatConsent() {
    return { data: { agreed } }
}

// 동의하기 (챗봇을 처음 쓸 때 한 번)
export async function agreeChatConsent() {
    agreed = true
    return { data: { agreed } }
}

// 질문 보내기 (명세서 17번 POST /chatbot/messages)
// type: RECOMMEND(공고 추천) / NOTICE(공고 질문) / HELP(입력 도움), noticeId: 공고 질문일 때 고른 공고 번호
// 답: { data: { answer, source, items, link } } — 실제 API처럼 조금 기다렸다가 돌려줘요
export async function sendChatMessage({ type, noticeId, message }) {
    let hasProfile = false
    if (type === 'RECOMMEND') {
        // 추천은 추가 정보가 있어야 해서 실제 API로 확인해요 (진짜 챗봇 API는 서버가 알아서 확인해요)
        const p = await getProfile().catch(() => null)
        hasProfile = !!p?.data
    }
    await new Promise((resolve) => setTimeout(resolve, 700))
    return { data: mockAnswer({ type, noticeId, message, hasProfile }) }
}