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
export const VALUE_STATE = { VALUE: '기준 있음', NONE: '기준 없음', NOT_STATED: '미확인', NEEDS_REVIEW: '값 확인 필요' }

// 조건 코드 → 화면 이름 (DB rule_field.label과 같아요)
export const FIELD_LABEL = {
  AGE_MIN: '만 나이 하한', AGE_MAX: '만 나이 상한',
  HOUSEHOLD_SIZE_MIN: '가구원 수 하한', HOUSEHOLD_SIZE_MAX: '가구원 수 상한',
  MONTHLY_INCOME_MAX: '월소득 상한',
  TOTAL_ASSETS_SELF_MAX: '본인 총자산 상한', TOTAL_ASSETS_HOUSEHOLD_MAX: '세대 총자산 상한',
  CAR_VALUE_SELF_MAX: '본인 자동차 가액 상한', CAR_VALUE_HOUSEHOLD_MAX: '세대 자동차 가액 상한',
  HOMELESS_SELF_EQ: '본인 무주택 여부', HOMELESS_HOUSEHOLD_EQ: '가구원 무주택 여부',
  OCCUPATION_GROUP_EQ: '학업·직업 상태', MARITAL_STATUS_EQ: '혼인 여부',
  MARRIAGE_DURATION_MONTHS_MAX: '혼인 기간 상한',
  MINOR_CHILD_COUNT_MIN: '미성년 자녀 수 하한', MINOR_CHILD_COUNT_MAX: '미성년 자녀 수 상한',
  YOUNGEST_CHILD_BIRTH_DATE_MIN: '막내 자녀 출생일',
  SUBSCRIPTION_PAYMENT_COUNT_MIN: '청약통장 납입 횟수 하한',
  RESIDENCE_REGION_EQ: '거주 지역',
  EXCLUSION: '신청 제한 사유', INFO: '참고 사항', OTHER: '기타 조건',
}

// 숫자로 비교하는 조건의 단위 (원 단위 금액은 쉼표를 넣어 보여 줘요)
const FIELD_UNIT = {
  AGE_MIN: '세', AGE_MAX: '세', HOUSEHOLD_SIZE_MIN: '명', HOUSEHOLD_SIZE_MAX: '명',
  MONTHLY_INCOME_MAX: '원', TOTAL_ASSETS_SELF_MAX: '원', TOTAL_ASSETS_HOUSEHOLD_MAX: '원',
  CAR_VALUE_SELF_MAX: '원', CAR_VALUE_HOUSEHOLD_MAX: '원', MARRIAGE_DURATION_MONTHS_MAX: '개월',
  MINOR_CHILD_COUNT_MIN: '명', MINOR_CHILD_COUNT_MAX: '명', SUBSCRIPTION_PAYMENT_COUNT_MIN: '회',
}

// 글자 값에 들어 있는 코드 → 화면 글자
const CODE_TEXT = {
  TRUE: '예', FALSE: '아니요', SINGLE: '미혼', ENGAGED: '예비 신혼부부', MARRIED: '기혼',
  STUDENT: '대학생', JOB_SEEKER: '취업준비생', EARLY_CAREER: '사회초년생', NONE: '해당없음',
}

// 이 조건은 숫자 값(valueNum)으로 저장하나요? (아니면 글자 값 valueText)
export function isNumberField(fieldCode) {
  return fieldCode in FIELD_UNIT
}

// 단위 (고치기 창의 숫자 칸 옆에 보여 줘요)
export const unitOf = (fieldCode) => FIELD_UNIT[fieldCode] ?? ''

// DB 조건 한 줄 → 기준 글자. 예: { MONTHLY_INCOME_MAX, valueNum: 4693016, householdSize: 3 } → '3인 가구 · 4,693,016원 이하'
export function criterionOf(r) {
  const code = r.fieldCode
  let text = ''
  if (r.valueNum != null && isNumberField(code)) {
    const n = Number(r.valueNum)
    const unit = FIELD_UNIT[code]
    const num = unit === '원' ? n.toLocaleString('ko-KR') : String(n)
    const dir = code.endsWith('_MIN') ? ' 이상' : code.endsWith('_MAX') ? ' 이하' : ''
    text = `${num}${unit}${dir}`
  } else if (r.valueText) {
    text = r.valueText.replace(/\b[A-Z][A-Z_]*[A-Z]\b/g, (c) => CODE_TEXT[c] ?? c)
    if (code === 'YOUNGEST_CHILD_BIRTH_DATE_MIN') text += ' 이후'
  } else if (r.valueNum != null) {
    text = String(Number(r.valueNum))
  }
  const extra = [
    r.householdSize ? `${r.householdSize}인 가구` : '',
    r.incomeBasis || '',
    r.rankNo ? `${r.rankNo}순위` : '',
  ].filter(Boolean).join(' · ')
  return extra && text ? `${extra} · ${text}` : text || extra
}

// 추출 단계 · 모델 이름 (DB extraction_run.stage · model)
export const RUN_STAGE = { FIRST: '1차 추출', RETRY: '재추출' }
export const modelName = (model) => (model?.includes('sonnet') ? 'Sonnet' : model?.includes('haiku') ? 'Haiku' : model || '')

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
  if (!notice.applyStartDate) return { text: '일정 미정', cls: 'mute' } // 공고 찾기와 같은 말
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