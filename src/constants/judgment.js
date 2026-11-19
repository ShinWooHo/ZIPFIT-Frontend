// 공고 판정 결과: 판정 API의 status 값 → 화면에 보일 이름과 배지 색 (색은 style.css의 .badge)
// 기획안 3-3 ②: 공고 단위로는 '신청 가능 / 확인 필요 / 신청 불가'로 보여 줘요
// ('충족 / 불충족 / 확인 필요'는 조건 하나하나의 결과에 써요 → 공고 상세)
// 챗봇 추천 답에서 쓰고, 나중에 공고 목록의 판정 배지·탭에서도 같이 써요
export const JUDGMENT_STATUS = {
    ELIGIBLE: { label: '신청 가능', badge: 'badge--ok' },
    NEEDS_REVIEW: { label: '확인 필요', badge: 'badge--chk' },
    INELIGIBLE: { label: '신청 불가', badge: 'badge--no' },
}