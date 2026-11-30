import client from './client'

// 전체 공고 판정 (GET /judgments, API 15)
// 저장된 내 추가 정보 8개로 모든 공고를 한 번에 판정해요. 페이지 나눔 없이 전부 와요
// 응답 data: [{ noticeId, title, status }]
// status: ELIGIBLE(신청 가능) / NEEDS_REVIEW(확인 필요) / INELIGIBLE(신청 불가)
export function getJudgments() {
    return client.get('/judgments')
}

// 공고별 최종 판정 (POST /notices/{noticeId}/judgment, API 16)
// answers: { 추가 질문 inputCode: 답 } — 답한 질문만 넣어요. 빈 객체 {}도 돼요(기본 정보만으로 판정)
// 빈 칸('')이나 빈 선택([])을 넣으면 서버가 400(INVALID_INPUT)으로 거절해요
// 응답 data: { noticeId, status, reviewReason, conditions: [{ label, criterion, status, quote, quotePage }] }
export function judgeNotice(noticeId, answers = {}) {
    return client.post(`/notices/${noticeId}/judgment`, { answers })
}

// 판정 근거 설명 (POST /notices/{noticeId}/judgment/explanation, API 17)
// 16번과 같은 answers를 보내면 같은 판정을 Claude가 쉬운 문장으로 풀어 줘요 (판정은 바꾸지 않아요)
// 응답 data: { noticeId, status, reviewReason, explanation }
// AI 키가 없거나 실패하면 503(JUDGMENT_EXPLANATION_UNAVAILABLE)
export function explainJudgment(noticeId, answers = {}) {
    return client.post(`/notices/${noticeId}/judgment/explanation`, { answers })
}