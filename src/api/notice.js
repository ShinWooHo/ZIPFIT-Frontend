import { MOCK_NOTICES } from '../mocks/notices'
import { MOCK_NOTICE_DETAILS, MOCK_NOTICE_RULES } from '../mocks/noticeDetails'

// 공고 목록 (명세서 8번 GET /notices, 담당 A)
// 지금은 공고 API가 없어서 예시 데이터를 돌려줘요.
// 실제 API처럼 { data: [...] } 모양으로 돌려줘서, 나중에 이 안만
// `return client.get('/notices')`로 바꾸면 화면은 안 고쳐도 돼요.
export async function getNotices() {
    return { data: MOCK_NOTICES }
}

// 공고 상세 (명세서 9번 GET /notices/{noticeId}, 담당 A)
// 목록 칸 + 상세 칸(모집공고일·당첨자 발표일·공고 원문 주소·공급 정보)을 합쳐서 돌려줘요.
// 없는 공고면 실제 API처럼 NOTICE_NOT_FOUND 오류를 내요 (api/client.js도 이 모양으로 오류를 넘겨요)
// 나중에 이 안만 `return client.get(`/notices/${noticeId}`)`로 바꿔요.
export async function getNotice(noticeId) {
    const id = Number(noticeId)
    const notice = MOCK_NOTICES.find((n) => n.noticeId === id)
    if (!notice) {
        throw { success: false, status: 404, code: 'NOTICE_NOT_FOUND', message: '공고를 찾을 수 없어요.' }
    }
    return { data: { ...notice, ...MOCK_NOTICE_DETAILS[id] } }
}

// 공고 조건 (명세서 10번 GET /notices/{noticeId}/rules, 담당 A)
// 조건마다 이름·기준·공고문 원문 문장·쪽수를 줘요 (조건을 아직 못 뽑은 공고는 빈 배열)
// 나중에 이 안만 `return client.get(`/notices/${noticeId}/rules`)`로 바꿔요.
export async function getNoticeRules(noticeId) {
    return { data: MOCK_NOTICE_RULES[Number(noticeId)] ?? [] }
}