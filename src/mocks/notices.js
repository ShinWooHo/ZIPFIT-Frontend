import { daysFromToday } from '../utils/format'

// 공고 예시 데이터 (공고 API가 생기기 전까지 화면에 띄우는 용도)
// 날짜는 오늘을 기준으로 만들어서 언제 열어도 '모집 중'으로 보여요
// 공고 API(명세서 8번 GET /notices)가 생기면 이 파일은 지우고 api/notice.js만 바꿔요
// noticeNo: 공고번호, applyChannels: 신청 방법
// source: 출처 기관 'LH' 또는 'SH' (DB의 notice.source와 같아요. 지역본부 이름은 DB에 없어서 안 보여 줘요)
// SH 공고는 API가 없어서 공고번호가 없어요 (관리자가 공고문을 등록) → noticeNo: null
export const MOCK_NOTICES = [
    { noticeId: 203, noticeNo: '2026-0198-정1', title: '인천검단 AA21블록 국민임대 예비입주자 모집', source: 'LH', region: '인천', area: '서구',
      supplyType: '국민임대', target: '일반', applyStartDate: daysFromToday(-2), applyEndDate: daysFromToday(0), supplyCount: 248, isCorrection: true,
      applyChannels: ['온라인'] },
    { noticeId: 305, noticeNo: '2026-0231', title: '화성동탄2 A-62블록 통합공공임대 입주자 모집', source: 'LH', region: '경기', area: '화성시',
      supplyType: '통합공공임대', target: '청년', applyStartDate: daysFromToday(2), applyEndDate: daysFromToday(4), supplyCount: 620, isCorrection: false,
      applyChannels: ['온라인'] },
    { noticeId: 411, noticeNo: null, title: '제48차 장기전세주택 입주자 모집', source: 'SH', region: '서울', area: '송파구 외',
      supplyType: '장기전세', target: '일반', applyStartDate: daysFromToday(6), applyEndDate: daysFromToday(7), supplyCount: 186, isCorrection: false,
      applyChannels: ['온라인', '현장'] },
    { noticeId: 512, noticeNo: '2026-0244', title: '청년 매입임대주택 1순위 입주자 모집', source: 'LH', region: '서울', area: '서울 전역',
      supplyType: '매입임대', target: '청년', applyStartDate: daysFromToday(5), applyEndDate: daysFromToday(9), supplyCount: 95, isCorrection: false,
      applyChannels: ['온라인'] },
    { noticeId: 618, noticeNo: '2026-0250', title: '전세임대 신혼부부Ⅰ 입주자 모집', source: 'LH', region: '경기', area: '경기 북부 전역',
      supplyType: '전세임대', target: '예비신혼', applyStartDate: daysFromToday(7), applyEndDate: daysFromToday(10), supplyCount: 300, isCorrection: false,
      applyChannels: ['온라인', '우편'] },
    { noticeId: 720, noticeNo: '2026-0262', title: '세종 6-3생활권 행복주택(신혼희망) 입주자 모집', source: 'LH', region: '세종', area: '세종시',
      supplyType: '행복주택(신혼희망)', target: '예비신혼', applyStartDate: daysFromToday(8), applyEndDate: daysFromToday(11), supplyCount: 140, isCorrection: false,
      applyChannels: ['온라인'] },
    { noticeId: 821, noticeNo: '2026-0270', title: '부산 명지 통합공공임대(신혼희망) 입주자 모집', source: 'LH', region: '부산', area: '강서구',
      supplyType: '통합공공임대(신혼희망)', target: '예비신혼', applyStartDate: daysFromToday(12), applyEndDate: daysFromToday(14), supplyCount: 210, isCorrection: false,
      applyChannels: ['온라인'] },
]