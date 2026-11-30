// 공고 판정 결과: 판정 API의 status 값 → 화면에 보일 이름과 배지 색 (색은 style.css의 .badge)
// 기획안 3-3 ②: 공고 단위로는 '신청 가능 / 확인 필요 / 신청 불가'로 보여 줘요
// ('충족 / 불충족 / 확인 필요'는 조건 하나하나의 결과에 써요 → 공고 상세)
// 공고 목록 배지와 공고 상세 '내 판정'에서 같이 써요
export const JUDGMENT_STATUS = {
    ELIGIBLE: { label: '신청 가능', badge: 'badge--ok' },
    NEEDS_REVIEW: { label: '확인 필요', badge: 'badge--chk' },
    INELIGIBLE: { label: '신청 불가', badge: 'badge--no' },
}

// 조건 하나의 결과 (16번 conditions[].status) → 공고 상세 '신청 조건' 줄마다 붙는 배지
export const CONDITION_STATUS = {
    ELIGIBLE: { label: '충족', badge: 'badge--ok' },
    NEEDS_REVIEW: { label: '확인 필요', badge: 'badge--chk' },
    INELIGIBLE: { label: '불충족', badge: 'badge--no' },
}

// 조건 기준에 코드 값으로 오는 것 → 화면 글자 (예: '기준: SINGLE' → '기준: 미혼')
// 혼인 여부는 회원가입 화면, 학업·직업 상태는 입력 항목(12번) 선택지와 같은 이름이에요
export const CRITERION_CODE_TEXT = {
    TRUE: '예',
    FALSE: '아니요',
    SINGLE: '미혼',
    ENGAGED: '예비 신혼부부',
    MARRIED: '기혼',
    STUDENT: '대학생',
    JOB_SEEKER: '취업준비생',
    EARLY_CAREER: '사회초년생',
    NONE: '해당없음',
}

// 16번 조건 이름(label) 중 따로 모아 보여 줄 것 (DB rule_field의 이름과 같아요)
export const OTHER_CONDITION_LABEL = '기타 조건'                 // 자동으로 비교할 수 없는 조건 → '공고문에서 직접 확인'
export const NOTE_CONDITION_LABELS = ['신청 제한 사유', '참고 사항'] // 입력 없이 통과로 보는 안내 → '신청 제한 사유 · 참고 사항'


// 확인 필요일 때 이유 (16번 reviewReason) → '내 판정' 카드 안내 문장
export const REVIEW_REASON_TEXT = {
    NOTICE_NOT_APPROVED: '이 공고의 조건은 아직 검수 중이에요. 검수가 끝나면 정확한 결과를 보여 드려요.',
    ADDITIONAL_ANSWERS_REQUIRED: '추가 질문에 답하면 결과를 확정할 수 있어요.',
    PROFILE_OR_RULES_UNAVAILABLE: '내 정보나 공고 조건을 더 확인해야 해요. 조건별 결과를 확인해 주세요.',
}