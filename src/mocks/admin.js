import { daysFromToday } from '../utils/format'

// 관리자 화면 예시 데이터 (관리자 API 23~27번이 생기기 전까지 화면에 띄우는 용도)
// 연결할 때는 api/admin.js만 실제 호출로 바꾸고, 이 파일은 지워요.
//
// 공고 추출 상태 extractStatus (DB notice.extract_status와 같은 이름)
//   REVIEW_REQUIRED: 관리자용 확인 필요 (검증 실패 · 추출 실패 모두 여기로 와요)
//   APPROVED: 승인됨 (검증 통과로 자동 승인 · 관리자 승인)
//   PENDING(추출 전)은 화면에 보여 주지 않아요 (11-26 결정: '추출 대기' 없앰)
// 조건 값 상태 valueState (DB eligibility_rule.value_state와 같은 이름)
//   VALUE: 기준 있음 / NONE: 기준 없음 / NOT_STATED: 미확인 (AI가 기준값을 못 찾음)
// 조건 검사 check: OK 검증 통과 / WARN 확인 필요 / EDITED 관리자 수정 / CONFIRMED 관리자 확인
// 날짜는 오늘을 기준으로 만들어서 언제 열어도 접수 시작 전으로 보여요.

// n일 전 시각 → '2026-11-25T03:00:00' (실제 API의 날짜 모양)
const ago = (days, time) => `${daysFromToday(-days)}T${time}:00`

const HOMELESS = '입주자모집공고일 현재 무주택세대구성원'
const INCOME = (p) => `해당 세대의 월평균소득이 전년도 도시근로자 가구원수별 가구당 월평균소득의 ${p}% 이하인 자`
const SAME = '같은 이유로 다시 통과하지 못했어요'

// 조건 한 줄 (기본은 검증 통과). 기준값이 없으면 미확인
function rule(ruleId, segment, label, criterion, quote, quotePage, extra = {}) {
  return {
    ruleId, segment, label, criterion, quote, quotePage,
    valueState: criterion ? 'VALUE' : 'NOT_STATED',
    check: 'OK', issue: '', quoteMissing: false, ...extra,
  }
}
// 확인 필요 조건 (issue: 관리자에게 보여 줄 문제 설명)
const needs = (issue, extra = {}) => ({ check: 'WARN', issue, ...extra })
// 추출 기록 한 줄 (DB extraction_run)
const run = (runAt, model, stage, result, message, inputTokens, outputTokens) =>
  ({ runAt, model, stage, result, message, inputTokens, outputTokens })

// 공고 한 건. 빠진 칸은 기본값으로 채워요
function notice(n) {
  return {
    noticeNo: null, supplyType: null, region: null, applyStartDate: null, applyEndDate: null,
    registeredBy: null, detailUrl: null, originalNoticeId: null, originalNoticeNo: null,
    reviewReason: '', reviewDetail: '', approvedBy: null, approvedAt: null,
    fileName: null, pageCount: 0, runs: [], rules: [], ...n,
  }
}

export const MOCK_ADMIN_NOTICES = [
  // ---------- 관리자용 확인 필요 ----------
  notice({
    noticeId: 931, source: 'LH', noticeNo: '2026-0251', title: '고양장항 A-4블록 행복주택 입주자 모집',
    supplyType: '행복주택', region: '경기 고양시', applyStartDate: daysFromToday(3), applyEndDate: daysFromToday(5),
    collectedAt: ago(1, '03:00'), extractStatus: 'REVIEW_REQUIRED',
    reviewReason: '값이 근거 문장과 달라요',
    reviewDetail: 'AI가 뽑은 소득 기준(120%)이 근거 문장(100%)과 맞지 않아요. Sonnet으로 다시 뽑아도 같아서 확인 필요로 넘어왔어요.',
    fileName: '2026-0251_고양장항A-4_행복주택_공고문.pdf', pageCount: 24,
    runs: [
      run(ago(1, '03:12'), 'Haiku', '1차 추출', 'FAIL', '소득 값(120%)이 근거 문장에 없어요', 21480, 1162),
      run(ago(1, '03:13'), 'Sonnet', '재추출', 'FAIL', SAME, 21480, 1347),
    ],
    rules: [
      rule(9311, '청년', '나이', '만 19세 이상 39세 이하', '입주자모집공고일 현재 만 19세 이상 만 39세 이하인 무주택자', 3),
      rule(9312, '공통', '무주택', '무주택 세대구성원', HOMELESS, 4),
      rule(9313, '청년', '소득', '도시근로자 월평균소득 120% 이하', INCOME(100), 5,
        needs('값(120%)이 근거 문장(100%)과 달라요. Sonnet으로 다시 뽑아도 120%가 나왔어요. 5쪽 표에서 청년 계층 값을 확인해 주세요.')),
      rule(9314, '청년', '총자산', '2억 5,400만원 이하', '총자산가액 합산기준 254,000천원 이하', 6),
      rule(9315, '청년', '자동차', '3,708만원 이하', '보유 자동차 가액이 37,080천원 이하', 6),
      rule(9316, '신혼부부', '혼인 기간', '', '', null,
        needs('신혼부부 계층의 혼인 기간 문장을 찾지 못했어요. 기준이 있으면 값과 문장을 넣고, 없으면 ‘기준 없음’으로 바꿔 주세요.')),
    ],
  }),
  notice({
    noticeId: 932, source: 'SH', title: '2026년 2차 청년 매입임대주택 입주자 모집',
    supplyType: '매입임대', region: '서울 전역', applyStartDate: daysFromToday(4), applyEndDate: daysFromToday(6),
    collectedAt: ago(1, '16:40'), registeredBy: '오세린', extractStatus: 'REVIEW_REQUIRED',
    reviewReason: '그림으로 된 쪽이 있어요',
    reviewDetail: '4~5쪽이 그림(스캔)이라 글자를 못 뽑았어요. 소득 · 총자산 기준이 이 쪽에 있어서 공고문을 보고 직접 넣어 주세요.',
    fileName: 'SH_2026-2차_청년매입임대_모집공고.pdf', pageCount: 12,
    runs: [
      run(ago(1, '17:00'), 'Haiku', '1차 추출', 'FAIL', '4~5쪽에서 글자를 못 뽑았어요 (그림 쪽)', 9620, 712),
      run(ago(1, '17:01'), 'Sonnet', '재추출', 'FAIL', SAME, 9620, 655),
    ],
    rules: [
      rule(9321, '청년', '나이', '만 19세 이상 39세 이하', '입주자모집공고일 현재 만 19세 이상 만 39세 이하인 미혼 무주택자', 3),
      rule(9322, '청년', '무주택', '무주택자', '입주자모집공고일 현재 무주택자', 3),
      rule(9323, '청년', '소득', '', '', 4, needs('4쪽이 그림이라 글자를 못 뽑았어요. 공고문 4쪽을 보고 값과 원문 문장을 직접 넣어 주세요.')),
      rule(9324, '청년', '총자산', '', '', 5, needs('5쪽이 그림이라 글자를 못 뽑았어요. 공고문 5쪽을 보고 값과 원문 문장을 직접 넣어 주세요.')),
      rule(9325, '청년', '자동차', '3,708만원 이하', '자동차 가액 37,080천원 이하', 6),
    ],
  }),
  notice({
    noticeId: 933, source: 'LH', noticeNo: '2026-0254', title: '2026년 3차 전세임대 신혼부부Ⅱ 입주자 모집',
    supplyType: '전세임대', region: '인천 전역', applyStartDate: daysFromToday(6), applyEndDate: daysFromToday(10),
    collectedAt: ago(0, '03:00'), extractStatus: 'REVIEW_REQUIRED',
    reviewReason: '근거 문장을 못 찾았어요',
    reviewDetail: 'AI가 근거로 준 자동차 문장이 7쪽에 없어요. 지어낸 문장일 수 있어서 확인 필요로 넘어왔어요.',
    fileName: '2026-0254_전세임대_신혼부부Ⅱ_공고문.pdf', pageCount: 18,
    runs: [
      run(ago(0, '03:20'), 'Haiku', '1차 추출', 'FAIL', '자동차 근거 문장이 7쪽에 없어요', 17310, 980),
      run(ago(0, '03:21'), 'Sonnet', '재추출', 'FAIL', SAME, 17310, 1044),
    ],
    rules: [
      rule(9331, '신혼부부', '혼인 기간', '혼인 7년 이내', '혼인 기간이 7년 이내인 신혼부부', 3),
      rule(9332, '공통', '무주택', '무주택 세대구성원', HOMELESS, 4),
      rule(9333, '신혼부부', '소득', '도시근로자 월평균소득 100% 이하', INCOME(100), 5),
      rule(9334, '신혼부부', '총자산', '3억 3,700만원 이하', '총자산가액 합산기준 337,000천원 이하', 6),
      rule(9335, '신혼부부', '자동차', '3,683만원 이하', '보유 자동차 가액 36,830천원 이하인 자', 7,
        needs('AI가 준 문장이 7쪽에 없어요. 7쪽에 비슷한 문장(“자동차 가액 37,080천원 이하”)이 있어요. 값과 문장을 고쳐 주세요.', { quoteMissing: true })),
    ],
  }),
  notice({
    noticeId: 934, source: 'LH', noticeNo: '2026-0226-정1', title: '[정정공고] 수원당수 A-3블록 국민임대 입주자 모집',
    supplyType: '국민임대', region: '경기 수원시', applyStartDate: daysFromToday(9), applyEndDate: daysFromToday(11),
    collectedAt: ago(0, '03:00'), extractStatus: 'REVIEW_REQUIRED', originalNoticeId: 930, originalNoticeNo: '2026-0226',
    reviewReason: '값이 범위를 벗어나요',
    reviewDetail: '총자산 값이 34만 5천원으로 들어왔어요. 공고문 금액 단위가 천원이라 3억 4,500만원일 수 있어요.',
    fileName: '2026-0226-정1_수원당수A-3_국민임대_정정공고문.pdf', pageCount: 20,
    runs: [
      run(ago(0, '03:23'), 'Haiku', '1차 추출', 'FAIL', '총자산 값이 너무 작아요 (범위 밖)', 19880, 1203),
      run(ago(0, '03:24'), 'Sonnet', '재추출', 'FAIL', SAME, 19880, 1251),
    ],
    rules: [
      rule(9341, '공통', '무주택', '무주택 세대구성원', HOMELESS, 4),
      rule(9342, '공통', '소득', '도시근로자 월평균소득 70% 이하', INCOME(70), 5),
      rule(9343, '공통', '총자산', '34만 5천원 이하', '총자산가액 합산기준 345,000천원 이하', 6,
        needs('값이 너무 작아요 (34만 5천원). 공고문 금액 단위가 천원이라 3억 4,500만원이 맞는지 6쪽을 보고 고쳐 주세요.')),
      rule(9344, '공통', '자동차', '3,708만원 이하', '보유 자동차 가액이 37,080천원 이하', 7),
    ],
  }),
  notice({
    noticeId: 935, source: 'LH', noticeNo: '2026-0258', title: '아산탕정 2-A2블록 통합공공임대 입주자 모집',
    supplyType: '통합공공임대', region: '충남 아산시', applyStartDate: daysFromToday(12), applyEndDate: daysFromToday(16),
    collectedAt: ago(0, '03:00'), extractStatus: 'REVIEW_REQUIRED',
    reviewReason: '기준이 없는지 확인해 주세요',
    reviewDetail: '자동차 기준 문장을 공고문에서 찾지 못했어요. 정말 기준이 없으면 ‘기준 없음’으로, 놓친 거면 값을 넣어 주세요.',
    fileName: '2026-0258_아산탕정2-A2_통합공공임대_공고문.pdf', pageCount: 22,
    runs: [
      run(ago(0, '03:25'), 'Haiku', '1차 추출', 'FAIL', '자동차 기준을 찾지 못했어요', 20410, 1090),
      run(ago(0, '03:26'), 'Sonnet', '재추출', 'FAIL', SAME, 20410, 1122),
    ],
    rules: [
      rule(9351, '공통', '무주택', '무주택 세대구성원', HOMELESS, 3),
      rule(9352, '공통', '소득', '기준 중위소득 150% 이하', '세대의 월평균소득이 기준 중위소득의 150% 이하인 자', 5),
      rule(9353, '공통', '총자산', '3억 4,500만원 이하', '총자산가액 합산기준 345,000천원 이하', 6),
      rule(9354, '공통', '자동차', '', '', null,
        needs('자동차 기준 문장을 찾지 못했어요. 공고문에 정말 없으면 ‘기준 없음’으로 바꿔 주세요.')),
    ],
  }),
  // 추출 실패도 관리자용 확인 필요로 와요 (11-26 결정). 조건이 없어서 승인은 못 하고, 이유만 보여 줘요
  notice({
    noticeId: 937, source: 'LH', noticeNo: '2026-0261', title: '평택고덕 A-49블록 행복주택 입주자 모집',
    supplyType: '행복주택', region: '경기 평택시', applyStartDate: daysFromToday(11), applyEndDate: daysFromToday(13),
    collectedAt: ago(0, '03:00'), extractStatus: 'REVIEW_REQUIRED',
    reviewReason: '추출 실패 · 공고문을 내려받지 못했어요',
    reviewDetail: 'LH에서 공고문 PDF를 3번 받아 보려 했지만 실패했어요.',
  }),
  notice({
    noticeId: 938, source: 'LH', noticeNo: '2026-0262', title: '김해율하 A-2블록 국민임대 입주자 모집',
    supplyType: '국민임대', region: '경남 김해시', applyStartDate: daysFromToday(15), applyEndDate: daysFromToday(17),
    collectedAt: ago(0, '03:00'), extractStatus: 'REVIEW_REQUIRED',
    reviewReason: '추출 실패 · AI 호출이 실패했어요',
    reviewDetail: '조건을 뽑는 AI 호출이 시간 안에 끝나지 않았어요.',
    fileName: '2026-0262_김해율하A-2_국민임대_공고문.pdf', pageCount: 18,
  }),

  // ---------- 승인됨 ----------
  notice({
    noticeId: 930, source: 'LH', noticeNo: '2026-0226', title: '수원당수 A-3블록 국민임대 입주자 모집',
    supplyType: '국민임대', region: '경기 수원시', applyStartDate: daysFromToday(9), applyEndDate: daysFromToday(11),
    collectedAt: ago(5, '03:00'), extractStatus: 'APPROVED', approvedBy: 'AUTO', approvedAt: ago(5, '03:18'),
    fileName: '2026-0226_수원당수A-3_국민임대_공고문.pdf', pageCount: 20,
    runs: [run(ago(5, '03:17'), 'Haiku', '1차 추출', 'PASS', '검증 통과', 19620, 1188)],
    rules: [
      rule(9301, '공통', '무주택', '무주택 세대구성원', HOMELESS, 4),
      rule(9302, '공통', '소득', '도시근로자 월평균소득 100% 이하', INCOME(100), 5),
      rule(9303, '공통', '총자산', '3억 4,500만원 이하', '총자산가액 합산기준 345,000천원 이하', 6),
      rule(9304, '공통', '자동차', '3,708만원 이하', '보유 자동차 가액이 37,080천원 이하', 7),
    ],
  }),
  notice({
    noticeId: 305, source: 'LH', noticeNo: '2026-0231', title: '화성동탄2 A-62블록 통합공공임대 입주자 모집',
    supplyType: '통합공공임대', region: '경기 화성시', applyStartDate: daysFromToday(2), applyEndDate: daysFromToday(4),
    collectedAt: ago(3, '03:00'), extractStatus: 'APPROVED', approvedBy: '한도윤', approvedAt: ago(2, '09:42'),
    fileName: '2026-0231_화성동탄2A-62_통합공공임대_공고문.pdf', pageCount: 22,
    runs: [
      run(ago(3, '03:14'), 'Haiku', '1차 추출', 'FAIL', '소득 값이 근거 문장과 달라요', 18340, 1096),
      run(ago(3, '03:15'), 'Sonnet', '재추출', 'FAIL', SAME, 18340, 1236),
    ],
    rules: [
      rule(3051, '청년', '나이', '만 19세 이상 39세 이하', '입주자모집공고일 현재 만 19세 이상 만 39세 이하인 자', 3),
      rule(3052, '공통', '무주택', '무주택 세대구성원', HOMELESS, 4),
      rule(3053, '공통', '소득', '기준 중위소득 150% 이하', '세대의 월평균소득이 기준 중위소득의 150% 이하인 자', 5, { check: 'EDITED' }),
      rule(3054, '청년', '거주 지역', '거주 · 근무 (경기)', '해당 주택건설지역(경기도)에 거주하거나 근무하는 자', 9, { check: 'EDITED' }),
    ],
  }),
  notice({
    noticeId: 821, source: 'LH', noticeNo: '2026-0270', title: '부산 명지 통합공공임대(신혼희망) 입주자 모집',
    supplyType: '통합공공임대(신혼희망)', region: '부산 강서구', applyStartDate: daysFromToday(14), applyEndDate: daysFromToday(16),
    collectedAt: ago(5, '03:00'), extractStatus: 'APPROVED', approvedBy: '오세린', approvedAt: ago(4, '15:20'),
    fileName: '2026-0270_부산명지_통합공공임대_공고문.pdf', pageCount: 20,
    runs: [
      run(ago(5, '03:16'), 'Haiku', '1차 추출', 'FAIL', '자동차 근거 문장이 7쪽에 없어요', 17920, 1011),
      run(ago(5, '03:17'), 'Sonnet', '재추출', 'FAIL', SAME, 17920, 1151),
    ],
    rules: [
      rule(8211, '신혼부부', '혼인 기간', '혼인 7년 이내', '혼인 기간이 7년 이내인 신혼부부', 3),
      rule(8212, '공통', '무주택', '무주택 세대구성원', HOMELESS, 4),
      rule(8213, '신혼부부', '소득', '도시근로자 월평균소득 130% 이하', INCOME(130), 5),
      rule(8214, '신혼부부', '자동차', '3,708만원 이하', '보유 자동차 가액이 37,080천원 이하', 7, { check: 'EDITED' }),
      rule(8215, '신혼부부', '거주 지역', '거주 (부산 · 울산 · 경남)', '부산광역시, 울산광역시, 경상남도에 거주하는 자', 8, { check: 'CONFIRMED' }),
    ],
  }),
  notice({
    noticeId: 512, source: 'LH', noticeNo: '2026-0244', title: '청년 매입임대주택 1순위 입주자 모집',
    supplyType: '매입임대', region: '서울 전역', applyStartDate: daysFromToday(5), applyEndDate: daysFromToday(9),
    collectedAt: ago(4, '03:00'), extractStatus: 'APPROVED', approvedBy: 'AUTO', approvedAt: ago(4, '03:11'),
    fileName: '2026-0244_청년매입임대_공고문.pdf', pageCount: 16,
    runs: [run(ago(4, '03:10'), 'Haiku', '1차 추출', 'PASS', '검증 통과', 16210, 1004)],
    rules: [
      rule(5121, '청년', '나이', '만 19세 이상 39세 이하', '입주자모집공고일 현재 만 19세 이상 만 39세 이하인 미혼 무주택자', 3),
      rule(5122, '공통', '무주택', '무주택자', '입주자모집공고일 현재 무주택자', 3),
      rule(5123, '청년', '소득', '도시근로자 월평균소득 100% 이하', INCOME(100), 4),
      rule(5124, '청년', '총자산', '2억 5,400만원 이하', '총자산가액 합산기준 254,000천원 이하', 5),
    ],
  }),
]

// 수정 이력 (DB review_log). 새 기록이 위에 와요. memo(고친 이유)는 표에 아직 칸이 없어요 → docs/07
export const MOCK_REVIEW_LOGS = [
  { loggedAt: ago(2, '09:42'), admin: '한도윤', noticeId: 305, noticeTitle: '화성동탄2 A-62블록 통합공공임대 입주자 모집', ruleLabel: null, before: '', after: '', kind: 'APPROVE', memo: '' },
  { loggedAt: ago(2, '09:40'), admin: '한도윤', noticeId: 305, noticeTitle: '화성동탄2 A-62블록 통합공공임대 입주자 모집', ruleLabel: '소득', before: '기준 중위소득 100% 이하', after: '기준 중위소득 150% 이하', kind: 'EDIT', memo: '5쪽 근거 문장의 값으로 고침' },
  { loggedAt: ago(2, '09:36'), admin: '한도윤', noticeId: 305, noticeTitle: '화성동탄2 A-62블록 통합공공임대 입주자 모집', ruleLabel: '거주 지역', before: '미확인', after: '거주 · 근무 (경기)', kind: 'EDIT', memo: '9쪽 신청자격 문장을 보고 넣음' },
  { loggedAt: ago(4, '15:20'), admin: '오세린', noticeId: 821, noticeTitle: '부산 명지 통합공공임대(신혼희망) 입주자 모집', ruleLabel: null, before: '', after: '', kind: 'APPROVE', memo: '' },
  { loggedAt: ago(4, '15:18'), admin: '오세린', noticeId: 821, noticeTitle: '부산 명지 통합공공임대(신혼희망) 입주자 모집', ruleLabel: '거주 지역', before: '거주 (부산 · 울산 · 경남)', after: '거주 (부산 · 울산 · 경남)', kind: 'CONFIRM', memo: '값을 바꾸지 않고 확인' },
  { loggedAt: ago(4, '15:16'), admin: '오세린', noticeId: 821, noticeTitle: '부산 명지 통합공공임대(신혼희망) 입주자 모집', ruleLabel: '자동차', before: '3,683만원 이하', after: '3,708만원 이하', kind: 'EDIT', memo: '7쪽 문장의 값으로 고침' },
]

// 대시보드 숫자 (명세에 API가 없어요 → docs/07 관리자 목업 1 · 2번)
export const MOCK_ADMIN_STATS = {
  // 최근 7일 추출 결과: 1차 통과 / 재추출에서 통과 / 재추출해도 실패(확인 필요)
  extraction: { first: 9, second: 3, review: 7 },
  // 오늘 실행한 자동 작업(배치). 실행 기록 표(batch_run)가 아직 없어요
  batches: [
    { status: 'ok', name: 'LH 공고 수집', at: ago(0, '03:00'), summary: '새 공고 5건 · 상세 · 공급정보까지 받았어요', note: 'LH API 연결이 2번 끊겼지만 다시 시도해서 받았어요' },
    { status: 'ok', name: '새 공고 알림 발송', at: ago(0, '03:01'), summary: '새 공고 5건 · 128명에게 보냈어요', note: '' },
    { status: 'warn', name: '공고문 내려받기 · 글자 추출', at: ago(0, '03:05'), summary: '5건 중 4건 성공', note: '평택고덕 A-49블록 공고문을 받지 못해서 확인 필요로 넘겼어요' },
    { status: 'warn', name: '조건 추출 (Haiku → Sonnet)', at: ago(0, '03:20'), summary: '4건 중 3건 추출 · 3건 모두 확인 필요', note: '김해율하 A-2블록은 AI 호출이 실패해서 확인 필요로 넘겼어요' },
  ],
  // 이번 달 조건 추출에 쓴 토큰 (DB extraction_run 합계)
  aiUsage: [
    { model: 'Haiku', stage: '1차 추출', runs: 41, inputTokens: 742180, outputTokens: 51320 },
    { model: 'Sonnet', stage: '재추출', runs: 17, inputTokens: 309440, outputTokens: 24180 },
  ],
  // 회원 수 (개인정보는 숫자만, 소득 · 자산 같은 값은 보여 주지 않아요)
  members: { total: 312, profile: 241, alarm: 198, chatConsent: 156 },
}