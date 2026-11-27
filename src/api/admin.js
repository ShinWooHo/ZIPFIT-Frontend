import { MOCK_ADMIN_NOTICES, MOCK_REVIEW_LOGS, MOCK_ADMIN_STATS } from '../mocks/admin'
import { ruleText } from '../constants/admin'
import { daysFromToday } from '../utils/format'

// 관리자 화면 API (명세서 23~27번 + 명세에 없는 대시보드 · 다시 추출)
// 지금은 API가 없어서 예시 데이터를 돌려줘요. 실제 API처럼 { data } 모양으로 돌려주니까,
// 연결할 때는 함수 안만 client 호출로 바꾸면 화면은 안 고쳐도 돼요.
//   예: return client.get('/admin/reviews', { params: { status } })
// 주의: 화면 주소 /admin/reviews 와 API 주소 GET /admin/reviews 가 같아요.
//   vite.config.js 프록시에 넣을 때 화면 요청(HTML)은 Vue가 받게 빼야 해요 (bypass로 Accept가 text/html이면 /index.html).
// 고치기 · 승인처럼 바꾸는 요청은 예시 데이터를 메모리에서만 바꿔요 (새로고침하면 처음으로 돌아가요).

const notices = structuredClone(MOCK_ADMIN_NOTICES) // 원본 예시는 그대로 두고 복사본을 바꿔요
const logs = structuredClone(MOCK_REVIEW_LOGS)
const ADMIN_NAME = '관리자' // 실제로는 서버가 로그인한 관리자로 기록해요

const warnCount = (n) => n.rules.filter((r) => r.check === 'WARN').length

// 목록에 보여 줄 칸만 (조건 · 추출 기록은 빼고 개수만)
function summary(n) {
  const { rules, runs, ...rest } = n
  return { ...rest, ruleCount: rules.length, warnCount: warnCount(n) }
}

// 지금 시각 → '2026-11-27T14:05:00'
function now() {
  const t = new Date()
  const p = (v) => String(v).padStart(2, '0')
  return `${daysFromToday(0)}T${p(t.getHours())}:${p(t.getMinutes())}:00`
}

// 실제 API의 오류 모양 (api/client.js도 이 모양으로 넘겨요)
const error = (status, code, message) => ({ success: false, status, code, message })

function findNotice(noticeId) {
  const n = notices.find((x) => x.noticeId === Number(noticeId))
  if (!n) throw error(404, 'NOTICE_NOT_FOUND', '공고를 찾을 수 없어요.')
  return n
}

function findRule(ruleId) {
  for (const n of notices) {
    const r = n.rules.find((x) => x.ruleId === Number(ruleId))
    if (r) return { n, r }
  }
  throw error(404, 'RULE_NOT_FOUND', '조건을 찾을 수 없어요.')
}

function addLog(n, r, kind, before, after, memo) {
  logs.unshift({
    loggedAt: now(), admin: ADMIN_NAME, noticeId: n.noticeId, noticeTitle: n.title,
    ruleLabel: r ? r.label : null, before, after, kind, memo: memo ?? '',
  })
}

// 23 검수 대상 목록 (GET /admin/reviews, 담당 B). status: REVIEW_REQUIRED 또는 APPROVED
export async function getReviews(status = 'REVIEW_REQUIRED') {
  return { data: notices.filter((n) => n.extractStatus === status).map(summary) }
}

// 24 검수 상세 (GET /admin/reviews/{noticeId}, 담당 B): 추출한 조건 · 원문 근거 · 추출 기록
export async function getReview(noticeId) {
  return { data: structuredClone(findNotice(noticeId)) }
}

// 25 조건 수정 (PUT /admin/rules/{ruleId}, 담당 B). 저장하면 수정 이력에 한 줄 남아요
// 기준 값을 글자 하나로 받아요. 실제 표는 value_num · value_text 등으로 나뉘어서 요청 모양은 연결할 때 맞춰요 (docs/07 관리자 목업 9번)
export async function updateRule(ruleId, { valueState, segment, criterion, quote, quotePage, memo }) {
  const { n, r } = findRule(ruleId)
  const before = ruleText(r)
  Object.assign(r, {
    valueState, segment, quote, quotePage,
    criterion: valueState === 'VALUE' ? criterion : '',
    check: 'EDITED', issue: '', quoteMissing: false,
  })
  addLog(n, r, 'EDIT', before, ruleText(r), memo)
  return { data: structuredClone(r) }
}

// '이대로 맞아요' (값을 바꾸지 않고 확인). 명세에 따로 없어요
// → 25번에 같은 값을 보낼지, 따로 만들지 정해야 해요 (docs/07 관리자 목업 6번)
export async function confirmRule(ruleId) {
  const { n, r } = findRule(ruleId)
  r.check = 'CONFIRMED'
  r.issue = ''
  addLog(n, r, 'CONFIRM', ruleText(r), ruleText(r), '값을 바꾸지 않고 확인')
  return { data: structuredClone(r) }
}

// 26 검수 승인 (POST /admin/reviews/{noticeId}/approve, 담당 B). 승인하면 판정에 쓰여요
export async function approveReview(noticeId) {
  const n = findNotice(noticeId)
  if (!n.rules.length || warnCount(n)) {
    throw error(400, 'REVIEW_NOT_DONE', '확인 필요 조건을 먼저 정리해 주세요.')
  }
  n.extractStatus = 'APPROVED'
  n.approvedBy = ADMIN_NAME
  n.approvedAt = now()
  addLog(n, null, 'APPROVE', '', '', '')
  return { data: summary(n) }
}

// 27 수정 이력 (GET /admin/review-logs, 담당 D 김하은)
export async function getReviewLogs() {
  return { data: structuredClone(logs) }
}

// 대시보드 숫자. 명세에 없어요 (docs/07 관리자 목업 1 · 2번)
export async function getAdminStats() {
  return { data: structuredClone(MOCK_ADMIN_STATS) }
}

// 다시 추출. 명세에 없어요 (docs/07 관리자 목업 8번)
export async function retryExtraction() {
  throw error(501, 'NOT_READY', '다시 추출하는 API는 아직 없어요.')
}