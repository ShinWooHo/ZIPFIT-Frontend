import client from './client'

// 전체 공고 판정 (GET /judgments, API 15)
// 저장된 내 추가 정보 8개로 모든 공고를 한 번에 판정해요. 페이지 나눔 없이 전부 와요
// 응답 data: [{ noticeId, title, status }]
// status: ELIGIBLE(신청 가능) / NEEDS_REVIEW(확인 필요) / INELIGIBLE(신청 불가)
export function getJudgments() {
    return client.get('/judgments')
}