import { daysLeft, monthDay } from '../utils/format'

// 관리자 화면에서 같이 쓰는 이름표와 도우미

// 공고 추출 상태 (DB notice.extract_status). 'PENDING'(추출 전)은 화면에 보여 주지 않아요 (11-26 결정)
// 관리자용 '확인 필요'예요. 사용자 판정의 '확인 필요'(NEEDS_REVIEW)와는 다른 칸이에요 (11-27 정리)
// '공개됨' 대신 '승인됨': 승인 전 공고도 공고 찾기에는 보이고, 승인해야 판정에 쓰여요 (docs/07 11-20)
export const REVIEW_STATUS = {
  REVIEW_REQUIRED: { label: '확인 필요', badge: 'badge--chk' },
  APPROVED: { label: '승인됨', badge: 'badge--ok' },
}

// 조건 값 상태 (DB eligibility_rule.value_state). 고치기 창에서는 VALUE · NONE만 골라요 (11-26 결정)
export const VALUE_STATE = { VALUE: '기준 있음', NONE: '기준 없음', NOT_STATED: '미확인' }

// 조건 검사 결과
export const RULE_CHECK = {
  OK: { label: '검증 통과', icon: 'check', cls: 'res--met' },
  WARN: { label: '확인 필요', icon: 'alert', cls: 'res--check' },
  EDITED: { label: '관리자 수정', icon: 'pencil', cls: 'res--brand' },
  CONFIRMED: { label: '관리자 확인', icon: 'check', cls: 'res--brand' },
}

// 수정 이력 종류 (DB review_log.result_status)
export const LOG_KIND = {
  EDIT: { label: '조건 수정', cls: 'tag--brand' },
  CONFIRM: { label: '확인', cls: 'tag--type' },
  APPROVE: { label: '승인', cls: 'tag--ok' },
}

// 고치기 창의 대상 계층 선택지 (공고에 다른 계층 이름이 있으면 그것도 같이 보여 줘요)
export const SEGMENTS = ['공통', '청년', '신혼부부', '일반', '고령자']

// '2026-11-25T09:42:00' → '11.25 09:42'
export function fmtAt(iso) {
  if (!iso) return ''
  return `${monthDay(iso.slice(0, 10))} ${iso.slice(11, 16)}`
}

// 오늘부터 n일 안의 기록인지 (대시보드의 '이번 주 수정 · 승인'을 셀 때)
export function withinDays(iso, n) {
  return daysLeft(iso.slice(0, 10)) > -n
}

// 조건 값을 한 줄 글로 (수정 이력의 '바꾸기 전 → 바꾼 뒤'에 써요)
export function ruleText(rule) {
  return rule.valueState === 'VALUE' ? rule.criterion : VALUE_STATE[rule.valueState]
}

// 접수 시작까지 남은 날 표시. 확인 필요 공고는 접수 시작 전에 승인해야 해서 3일 안이면 눈에 띄게 보여요
export function startBadge(notice, open = false) {
  if (!notice.applyStartDate) return { text: '추출 후 알 수 있어요', cls: 'mute' }
  const d = daysLeft(notice.applyStartDate)
  if (d <= 0) return { text: '접수 중', cls: open ? 'dday' : 'dday dday--urgent' }
  return { text: `D-${d}`, cls: !open && d <= 3 ? 'dday dday--soon' : 'dday' }
}

// 접수 시작이 가까운 순서 (날짜를 아직 모르는 공고는 맨 뒤)
export function byApplyStart(a, b) {
  const da = a.applyStartDate ?? '9999-12-31'
  const db = b.applyStartDate ?? '9999-12-31'
  return da.localeCompare(db) || a.noticeId - b.noticeId
}