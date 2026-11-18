import { daysFromToday } from '../utils/format'

// 공고 예시 데이터 (공고 API가 생기기 전까지 화면에 띄우는 용도)
// 날짜는 오늘을 기준으로 만들어서 언제 열어도 '모집 중'으로 보여요
// 공고 API(명세서 8번 GET /notices)가 생기면 이 파일은 지우고 api/notice.js만 바꿔요
export const MOCK_NOTICES = [
    { noticeId: 203, title: '인천검단 AA21블록 국민임대 예비입주자 모집', org: 'LH 인천지역본부', region: '인천', area: '서구',
      supplyType: '국민임대', target: '일반', applyStartDate: daysFromToday(-2), applyEndDate: daysFromToday(0), supplyCount: 248, isCorrection: true },
    { noticeId: 305, title: '화성동탄2 A-62블록 통합공공임대 입주자 모집', org: 'LH 경기남부지역본부', region: '경기', area: '화성시',
      supplyType: '통합공공임대', target: '청년', applyStartDate: daysFromToday(2), applyEndDate: daysFromToday(4), supplyCount: 620, isCorrection: false },
    { noticeId: 411, title: '제48차 장기전세주택 입주자 모집', org: 'SH서울주택도시공사', region: '서울', area: '송파구 외',
      supplyType: '장기전세', target: '일반', applyStartDate: daysFromToday(6), applyEndDate: daysFromToday(7), supplyCount: 186, isCorrection: false },
    { noticeId: 512, title: '청년 매입임대주택 1순위 입주자 모집', org: 'LH 서울지역본부', region: '서울', area: '서울 전역',
      supplyType: '매입임대', target: '청년', applyStartDate: daysFromToday(5), applyEndDate: daysFromToday(9), supplyCount: 95, isCorrection: false },
    { noticeId: 618, title: '전세임대 신혼부부Ⅰ 입주자 모집', org: 'LH 경기북부지역본부', region: '경기', area: '경기 북부 전역',
      supplyType: '전세임대', target: '예비신혼', applyStartDate: daysFromToday(7), applyEndDate: daysFromToday(10), supplyCount: 300, isCorrection: false },
    { noticeId: 720, title: '세종 6-3생활권 행복주택(신혼희망) 입주자 모집', org: 'LH 세종특별본부', region: '세종', area: '세종시',
      supplyType: '행복주택(신혼희망)', target: '예비신혼', applyStartDate: daysFromToday(8), applyEndDate: daysFromToday(11), supplyCount: 140, isCorrection: false },
    { noticeId: 821, title: '부산 명지 통합공공임대(신혼희망) 입주자 모집', org: 'LH 부산울산지역본부', region: '부산', area: '강서구',
      supplyType: '통합공공임대(신혼희망)', target: '예비신혼', applyStartDate: daysFromToday(12), applyEndDate: daysFromToday(14), supplyCount: 210, isCorrection: false },
]