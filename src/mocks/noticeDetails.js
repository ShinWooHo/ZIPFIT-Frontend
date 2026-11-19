import { daysFromToday } from '../utils/format'

// 공고 상세 예시 데이터 (공고 API 9·10번이 생기기 전까지 화면에 띄우는 용도)
// 목록 예시(mocks/notices.js)와 같은 공고 번호로 이어져요
// 모양은 예시예요: 9·10번 응답 형식이 아직 안 정해져서, 정해지면 api/notice.js에서 맞춰요
// 공고 API가 생기면 이 파일은 지워요

const LH = 'https://apply.lh.or.kr'  // LH청약플러스 (실제 공고 주소는 API가 줘요)
const SH = 'https://www.i-sh.co.kr'  // SH 인터넷청약

// 공고 상세 (명세서 9번): 모집공고일, 당첨자 발표일, 공고 원문 주소, 공급 정보(주택형·호수·위치)
export const MOCK_NOTICE_DETAILS = {
    203: { noticeDate: daysFromToday(-9), winnerDate: daysFromToday(45), detailUrl: LH,
        supplyUnits: [
            { houseType: '전용 36㎡', count: 148, place: '인천 서구 검단 AA21블록' },
            { houseType: '전용 46㎡', count: 100, place: '인천 서구 검단 AA21블록' },
        ] },
    305: { noticeDate: daysFromToday(-5), winnerDate: daysFromToday(48), detailUrl: LH,
        supplyUnits: [
            { houseType: '전용 26㎡', count: 320, place: '경기 화성시 동탄2 A-62블록' },
            { houseType: '전용 36㎡', count: 300, place: '경기 화성시 동탄2 A-62블록' },
        ] },
    411: { noticeDate: daysFromToday(-3), winnerDate: daysFromToday(60), detailUrl: SH,
        supplyUnits: [
            { houseType: '전용 59㎡', count: 120, place: '서울 송파구 오금동' },
            { houseType: '전용 84㎡', count: 66, place: '서울 강동구 고덕동' },
        ] },
    512: { noticeDate: daysFromToday(-4), winnerDate: daysFromToday(52), detailUrl: LH,
        supplyUnits: [
            { houseType: '원룸형 (전용 17~29㎡)', count: 95, place: '서울 전역' },
        ] },
    618: { noticeDate: daysFromToday(-2), winnerDate: daysFromToday(55), detailUrl: LH,
        supplyUnits: [
            { houseType: '기존주택 전세 지원', count: 300, place: '경기 북부 전역' },
        ] },
    720: { noticeDate: daysFromToday(-1), winnerDate: daysFromToday(56), detailUrl: LH,
        supplyUnits: [
            { houseType: '전용 44㎡', count: 80, place: '세종 6-3생활권' },
            { houseType: '전용 55㎡', count: 60, place: '세종 6-3생활권' },
        ] },
    821: { noticeDate: daysFromToday(0), winnerDate: daysFromToday(60), detailUrl: LH,
        supplyUnits: [
            { houseType: '전용 51㎡', count: 130, place: '부산 강서구 명지동' },
            { houseType: '전용 59㎡', count: 80, place: '부산 강서구 명지동' },
        ] },
}

// 공고 조건 (명세서 10번): 조건 이름, 기준, 공고문 원문 문장과 쪽수
// 문장은 화면 확인용으로 지어낸 예시예요 (실제 공고문 문장이 아니에요)
// 411(SH)은 일부러 비워 뒀어요: 관리자가 공고문을 등록하고 아직 조건을 뽑기 전인 상태
export const MOCK_NOTICE_RULES = {
    203: [
        { ruleId: 2031, label: '무주택', criterion: '무주택세대구성원', quote: '모집공고일 현재 무주택세대구성원으로서 아래의 소득 및 자산 기준을 충족하는 분', quotePage: 2 },
        { ruleId: 2032, label: '소득', criterion: '도시근로자 월평균소득 70% 이하', quote: '해당 세대의 월평균소득이 전년도 도시근로자 가구원수별 가구당 월평균소득의 70% 이하인 분', quotePage: 3 },
        { ruleId: 2033, label: '총자산', criterion: '34,500만 원 이하', quote: '해당 세대가 보유하고 있는 총자산가액 합산 기준 34,500만 원 이하', quotePage: 3 },
        { ruleId: 2034, label: '자동차', criterion: '4,542만 원 이하', quote: '해당 세대가 보유하고 있는 자동차가액 4,542만 원 이하', quotePage: 3 },
    ],
    305: [
        { ruleId: 3051, label: '나이', criterion: '만 19세 이상 39세 이하', quote: '모집공고일 현재 만 19세 이상 만 39세 이하인 미혼 무주택자', quotePage: 4 },
        { ruleId: 3052, label: '혼인', criterion: '미혼', quote: '모집공고일 현재 만 19세 이상 만 39세 이하인 미혼 무주택자', quotePage: 4 },
        { ruleId: 3053, label: '소득', criterion: '기준 중위소득 120% 이하 (본인)', quote: '본인의 월평균소득이 기준 중위소득의 120% 이하인 분', quotePage: 5 },
        { ruleId: 3054, label: '총자산', criterion: '34,500만 원 이하', quote: '본인이 보유하고 있는 총자산가액 34,500만 원 이하', quotePage: 5 },
    ],
    411: [],
    512: [
        { ruleId: 5121, label: '나이', criterion: '만 19세 이상 39세 이하', quote: '모집공고일 현재 만 19세 이상 만 39세 이하인 미혼 무주택자', quotePage: 2 },
        { ruleId: 5122, label: '소득', criterion: '도시근로자 월평균소득 100% 이하 (본인+부모)', quote: '본인과 부모의 월평균소득 합계가 전년도 도시근로자 가구원수별 월평균소득의 100% 이하인 분', quotePage: 3 },
        { ruleId: 5123, label: '총자산', criterion: '25,100만 원 이하', quote: '본인의 총자산가액 25,100만 원 이하', quotePage: 3 },
        { ruleId: 5124, label: '자동차', criterion: '4,542만 원 이하', quote: '본인 소유 자동차가액 4,542만 원 이하', quotePage: 3 },
    ],
    618: [
        { ruleId: 6181, label: '혼인', criterion: '혼인 7년 이내 또는 예비신혼부부', quote: '모집공고일 현재 혼인 기간이 7년 이내인 신혼부부 또는 혼인 예정인 예비신혼부부', quotePage: 2 },
        { ruleId: 6182, label: '무주택', criterion: '무주택세대구성원', quote: '모집공고일 현재 무주택세대구성원인 분', quotePage: 2 },
        { ruleId: 6183, label: '소득', criterion: '도시근로자 월평균소득 70% 이하 (맞벌이 90%)', quote: '해당 세대의 월평균소득이 전년도 도시근로자 가구원수별 월평균소득의 70%(맞벌이 90%) 이하인 분', quotePage: 3 },
    ],
    720: [
        { ruleId: 7201, label: '혼인', criterion: '혼인 7년 이내 또는 예비신혼부부', quote: '모집공고일 현재 혼인 기간이 7년 이내인 신혼부부 또는 예비신혼부부', quotePage: 3 },
        { ruleId: 7202, label: '소득', criterion: '도시근로자 월평균소득 100% 이하', quote: '해당 세대의 월평균소득이 전년도 도시근로자 가구원수별 월평균소득의 100% 이하인 분', quotePage: 4 },
        { ruleId: 7203, label: '총자산', criterion: '34,500만 원 이하', quote: '해당 세대가 보유하고 있는 총자산가액 합산 기준 34,500만 원 이하', quotePage: 4 },
    ],
    821: [
        { ruleId: 8211, label: '혼인', criterion: '혼인 7년 이내 또는 예비신혼부부', quote: '모집공고일 현재 혼인 기간이 7년 이내인 신혼부부 또는 예비신혼부부', quotePage: 3 },
        { ruleId: 8212, label: '소득', criterion: '도시근로자 월평균소득 130% 이하', quote: '해당 세대의 월평균소득이 전년도 도시근로자 가구원수별 월평균소득의 130% 이하인 분', quotePage: 4 },
        { ruleId: 8213, label: '총자산', criterion: '36,200만 원 이하', quote: '해당 세대가 보유하고 있는 총자산가액 합산 기준 36,200만 원 이하', quotePage: 4 },
    ],
}