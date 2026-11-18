import { MOCK_NOTICES } from '../mocks/notices'

// 공고 목록 (명세서 8번 GET /notices, 담당 A)
// 지금은 공고 API가 없어서 예시 데이터를 돌려줘요.
// 실제 API처럼 { data: [...] } 모양으로 돌려줘서, 나중에 이 안만
// `return client.get('/notices')`로 바꾸면 화면은 안 고쳐도 돼요.
export async function getNotices() {
    return { data: MOCK_NOTICES }
}