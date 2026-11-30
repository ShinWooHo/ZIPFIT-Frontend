import client from './client'

export function getNotices(params = {}) {
    return client.get('/notices', { params })
}

export function getNotice(noticeId) {
    return client.get(`/notices/${noticeId}`)
}

// 지역별 공고 수 (GET /notices/region-counts, API 10)
// 응답 data: [{ region: '경기도', openCount, totalCount }] — region 값을 공고 목록(getNotices)의 region 필터에 그대로 넣어요
export function getRegionCounts(supplyType = '') {
    return client.get('/notices/region-counts', { params: { supplyType } })
}

export async function getExtraQuestions(noticeId) {
    const { data } = await client.get(`/notices/${noticeId}/extra-questions`)
    return data
}