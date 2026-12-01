import client from './client'
import { MOCK_REVIEW_LOGS, MOCK_ADMIN_STATS } from '../mocks/admin'
import { FIELD_LABEL, RUN_STAGE, criterionOf, modelName } from '../constants/admin'

// 관리자 화면 API
// 23 · 24 · 25 · 26 · 조건 추가는 실제 백엔드(장승훈 님)를 불러요.
// 백엔드는 DB 모양(fieldCode · valueNum · verified …)으로 주니까, 여기서 화면이 쓰는 모양(label · criterion · check …)으로 바꿔요.
// 27 수정 이력(김하은 님) · 대시보드 숫자 · 다시 추출은 아직 API가 없어서 예시 데이터예요.

// 백엔드 오류와 같은 모양 (api/client.js도 이 모양으로 넘겨요)
const error = (status, code, message) => ({ success: false, status, code, message })

// 마지막 추출 기록 → 검수 이유 한 줄 · 자세한 설명
function reasonOf(source, run) {
  if (!run) return { reviewReason: '추출 기록이 없어요', reviewDetail: '' }
  const why = (run.failureReason || '').split('\n').filter(Boolean)
  if (run.result === 'PASS') {
    return source === 'SH'
      ? { reviewReason: 'SH 공고 · 관리자 확인', reviewDetail: 'AI 추출이 자동 검증을 통과했어요. SH 공고는 관리자가 확인한 뒤 공개해요.' }
      : { reviewReason: '검증 통과', reviewDetail: '' }
  }
  return {
    reviewReason: why[0] || '자동 검증을 통과하지 못했어요',
    reviewDetail: why.slice(1).join(' · '),
  }
}

// 추출 기록 한 줄 (백엔드 ExtractionRunSummary → 화면)
const toRun = (r) => ({
  runAt: r.createdAt,
  model: modelName(r.model),
  stage: RUN_STAGE[r.stage] ?? r.stage,
  result: r.result,
  message: r.result === 'PASS' ? '검증 통과' : (r.failureReason || '검증 실패').replaceAll('\n', ' · '),
})

// 조건 한 줄 (백엔드 ReviewRule → 화면). raw는 고치기(25)에서 그대로 다시 보내요
const toRule = (r) => ({
  ruleId: r.ruleId,
  segment: r.segment || '공통',
  label: FIELD_LABEL[r.fieldCode] ?? r.fieldCode,
  criterion: criterionOf(r),
  quote: r.quote,
  quotePage: r.quotePage,
  valueState: r.valueState,
  check: r.verified ? 'OK' : 'WARN',
  issue: r.verified ? '' : '자동 검증을 통과하지 못한 줄이에요. 원문 문장이나 금액을 공고문과 비교해 주세요.',
  quoteMissing: false,
  raw: r,
})

// 목록 한 건 (백엔드 ReviewItem → 화면)
const toSummary = (n) => ({
  noticeId: n.noticeId,
  title: n.title,
  source: n.source,
  supplyType: n.supplyType,
  extractStatus: n.extractStatus,
  collectedAt: n.postDate,
  noticeNo: null, region: null, applyStartDate: null, applyEndDate: null, originalNoticeId: null,
  ...reasonOf(n.source, n.latestExtractionRun),
  ruleCount: null, warnCount: null,
})

// 검수 API(23 · 24)에는 지역 · 접수 기간이 없어서 공고 상세(8번 GET /notices/{id})에서 채워요. 못 불러오면 비워 둬요
async function addNoticeInfo(n) {
  try {
    const { data } = await client.get(`/notices/${n.noticeId}`)
    n.region = data.region
    n.supplyType = n.supplyType || data.supplyType
    n.applyStartDate = data.applyStartDate?.slice(0, 10) ?? null // 'YYYY-MM-DD'만 (D-day 계산용)
    n.applyEndDate = data.applyEndDate?.slice(0, 10) ?? null
  } catch {
    // 지역 · 날짜는 없어도 검수는 할 수 있어요
  }
}

// 23 검수 대상 목록 (GET /admin/reviews?page=). 백엔드는 검수 필요(REVIEW_REQUIRED) 공고만 줘요
// withCounts: 목록에 '남은 조건' 수 · 지역 · 접수 기간을 보여 줄 때만 공고마다 상세(24 · 8)를 한 번씩 더 불러요
export async function getReviews(status = 'REVIEW_REQUIRED', { withCounts = false } = {}) {
  if (status !== 'REVIEW_REQUIRED') return { data: [] } // 승인된 공고 목록 API는 없어요
  const items = []
  for (let page = 0; page < 20; page++) { // 한 쪽에 10건씩, 넉넉히 200건까지
    const { data } = await client.get('/admin/reviews', { params: { page } })
    items.push(...data.items)
    if (!data.hasNext) break
  }
  const list = items.map(toSummary)
  if (withCounts) {
    await Promise.all(list.map(async (n) => {
      try {
        const { data } = await client.get(`/admin/reviews/${n.noticeId}`)
        n.ruleCount = data.rules.length
        n.warnCount = data.rules.filter((r) => !r.verified).length
      } catch {
        // 한 건을 못 불러와도 목록은 보여 줘요
      }
      await addNoticeInfo(n)
    }))
  }
  return { data: list }
}

// 24 검수 상세 (GET /admin/reviews/{noticeId}): 추출한 조건 · 원문 근거 · 추출 기록
export async function getReview(noticeId) {
  const { data } = await client.get(`/admin/reviews/${noticeId}`)
  const notice = {
    ...toSummary(data),
    detailUrl: data.detailUrl,
    registeredBy: null, approvedBy: null, approvedAt: null,
    fileName: null, pageCount: 0, // 공고문 PDF를 화면에 보여 주는 API는 아직 없어요
    runs: [...data.extractionRuns].reverse().map(toRun), // 백엔드는 최신순 → 화면은 시간순
    rules: data.rules.map(toRule),
  }
  await addNoticeInfo(notice)
  return { data: notice }
}

// 25 조건 수정 (PUT /admin/rules/{ruleId}). 바꾸지 않은 칸(순위 · 가구원 수 · 소득 기준 등)은 원래 값 그대로 보내요
// 저장하면 백엔드가 수정 이력(review_log)에 전 · 후 값을 남겨요
export async function updateRule(ruleId, raw, { valueState, segment, valueNum, valueText, quote, quotePage }) {
  await client.put(`/admin/rules/${ruleId}`, {
    segment: segment && segment !== '공통' ? segment : null,
    rankNo: raw.rankNo,
    fieldCode: raw.fieldCode,
    householdSize: raw.householdSize,
    valueState,
    valueNum: valueState === 'VALUE' ? valueNum : null,
    valueText: valueState === 'VALUE' ? valueText : null,
    incomeBasis: raw.incomeBasis,
    addonKind: raw.addonKind,
    childTier: raw.childTier,
    quote: quote || null,
    quotePage,
  })
  return { data: { ruleId, quotePage } }
}

// 26 검수 승인 (POST /admin/reviews/{noticeId}/approve). 승인하면 공개(APPROVED)되고 판정에 쓰여요
export async function approveReview(noticeId) {
  return client.post(`/admin/reviews/${noticeId}/approve`)
}

// 공고문 PDF (명세 외 GET /admin/notices/{noticeId}/pdf, 관리자만). 화면 안에서 열 수 있게 Blob으로 받아요
// client가 응답 본문만 돌려줘서, 여기서는 받은 값이 바로 PDF 파일 내용이에요
export async function getNoticePdf(noticeId) {
  const data = await client.get(`/admin/notices/${noticeId}/pdf`, { responseType: 'blob' })
  return new Blob([data], { type: 'application/pdf' })
}


// 27 수정 이력 (GET /admin/review-logs, 담당 D 김하은) — 아직 API가 없어서 예시
export async function getReviewLogs() {
  return { data: structuredClone(MOCK_REVIEW_LOGS) }
}

// 대시보드 숫자. 명세에 없어요 (docs/07 관리자 목업 1 · 2번) — 예시
export async function getAdminStats() {
  return { data: structuredClone(MOCK_ADMIN_STATS) }
}

// 다시 추출. 명세에 없어요 (docs/07 관리자 목업 8번)
export async function retryExtraction() {
  throw error(501, 'NOT_READY', '다시 추출하는 API는 아직 없어요.')
}