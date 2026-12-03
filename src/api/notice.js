import client from './client'

export function getNotices(params = {}) {
    return client.get('/notices', { params })
}

// 응답 data의 applyDeadline은 인터넷 접수 마감 일시('2026-12-04T16:00:00'). 공고문에서 못 읽은 공고는 null이고,
// 그때는 applyEndDate 그날 끝까지 받는 것으로 봐요 (applyEndDate는 날짜만 있고 시각은 00:00)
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

// 공고 선정 순위 (POST /notices/{noticeId}/ranks)
// body: { residence, subscriptionCount } — 둘 다 선택. 비워 보내면 순위 기준만 오고 내 순위는 '입력 필요'로 와요
// 거주지가 주소(쿼리)에 남지 않게 POST로 보내요. 서버는 이 값을 저장하지 않아요
// 응답 data: { selection, selectionText, selectionQuote, selectionQuotePage,
//             criteria: [{ complexName, segment, areaFrom, areaBelow, rankNo, kind, regions, minCount, text, quote, quotePage }],
//             units: [{ complexName, segment, houseType, area, supplyCount, location, status, rankNo, missingInputs, reason }] }
// segment는 계층(청년, 신혼부부 등). 계층 구분이 없는 공고는 null
// selection이 RANKED인데 selectionQuote가 있으면 다른 순위(입주자격완화 순위 등)가 먼저 적용되는 공고예요.
// 그때 selectionText가 그 안내 문장이에요
export function getNoticeRanks(noticeId, body = {}) {
    return client.post(`/notices/${noticeId}/ranks`, body)
}

// 공고 신청현황 (GET /notices/{noticeId}/apply-status)
// LH 공지사항에 올라온 신청·접수현황 숫자예요. 글이 없는 공고는 posts가 빈 목록이에요
// 응답 data: { posts: [{ title, postedDate, url, stage, basis, rows: [{ complexName, houseType, groupName, recruitCount, applicantCount, rate }] }] }
export function getNoticeApplyStatus(noticeId) {
    return client.get(`/notices/${noticeId}/apply-status`)
}
