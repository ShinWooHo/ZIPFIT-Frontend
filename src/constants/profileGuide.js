// my '내 추가 정보' 항목별 안내 문구와 확인 사이트 (화면에만 쓰는 정적 내용)
// 항목 이름·입력 형식·선택지·단위는 서버(GET /input-fields)에서 받고, 여기 문구는 inputCode로 짝지어요

// 모르는 값을 바로 확인할 수 있는 곳
const SITES = {
  gov: 'https://www.gov.kr/mw/AA020InfoCappView.do?HighCtgCD=A01010001&CappBizCD=13100000015', // 정부24 주민등록등본
  home: 'https://www.applyhome.co.kr/ap/apd/selectHousePosesnList.do', // 청약홈 주택소유 확인
  household: 'https://www.applyhome.co.kr/ra/rab/selectHshldInfoProvdAgreRequestView.do', // 청약홈 세대구성원 등록/조회 (가구원 것은 동의를 받아야 보여요)
  tax: 'https://hometax.go.kr/websquare/websquare.html?w2xPath=/ui/pp/index_pp.xml&tmIdx=02&tm2lIdx=0206000000&tm3lIdx=0206070000', // 홈택스 소득금액증명
  myhome: 'https://www.myhome.go.kr/hws/portal/dgn/selectSelfDiagnosisIntroView.do', // 마이홈 자가진단
  kidi: 'https://www.kidi.or.kr/user/car/carprice.do', // 보험개발원 차량기준가액
}

// ask: 질문, q: 도움말 버튼 글자, a: 도움말 내용, link: 확인 사이트
export const PROFILE_GUIDE = {
  BIRTH_DATE: {
    ask: '생년월일을 입력해 주세요.',
    q: '왜 필요해요?',
    a: '청년(만 19~39세) 계층과 나이 제한이 있는 공고를 판정할 때 써요.',
    link: { url: SITES.gov, text: '정부24에서 주민등록등본 확인하기', hint: '등본 발급 화면 → 발급하기 → 로그인 후 생년월일 확인' },
  },
  OCCUPATION_GROUPS: {
    ask: '해당하는 학업·직업 상태를 모두 선택해 주세요. 해당하는 항목이 없다면 ‘해당없음’만 선택해 주세요.',
    q: '여러 개 골라도 돼요?',
    a: '네. 대학생이면서 취업준비생인 경우처럼 해당하는 걸 모두 고르세요. 어디에도 해당하지 않을 때만 ‘해당없음’을 고르고, 이때는 다른 항목과 같이 고를 수 없어요.',
  },
  HOMELESS_SELF: {
    ask: '본인은 현재 무주택자인가요?',
    q: '분양권도 집으로 쳐요?',
    a: '2018년 12월 11일 이후 계약한 분양권·입주권은 주택으로 봐요. 헷갈리면 청약홈 주택소유 확인으로 볼 수 있어요.',
    link: { url: SITES.home, text: '청약홈에서 주택소유 확인하기', hint: '인증서로 로그인하면 바로 주택소유확인 화면이 나와요' },
  },
  HOMELESS_HOUSEHOLD: {
    ask: '본인을 포함한 가구원 모두 무주택인가요? 1인 가구라면 본인의 무주택 여부를 선택해 주세요. 가구원의 주택 소유를 확인하기 어렵다면 ‘모름’을 골라 주세요.',
    q: '가구원은 누구까지예요?',
    a: '주민등록등본에 함께 오른 배우자, 직계존속·비속이에요. 혼자 살면 본인의 무주택 여부를 그대로 답하세요.',
    link: { url: SITES.household, text: '청약홈에서 가구원 동의 요청하기', hint: '가구원을 등록하고, 가구원이 자기 인증서로 ‘세대구성원 동의’를 하면 가구원 주택소유도 볼 수 있어요' },
  },
  HOUSEHOLD_SIZE: {
    ask: '가구원 수를 입력해 주세요.',
    q: '나도 세요?',
    a: '네, 본인을 포함해서 세요. 소득 기준이 가구원 수에 따라 달라져요.',
    link: { url: SITES.gov, text: '정부24에서 등본으로 가구원 확인하기', hint: '등본 발급 화면 → 발급하기 → 세대원 목록에서 가구원 수 세기' },
  },
  MONTHLY_INCOME: {
    ask: '본인의 월소득을 원 단위로 입력해 주세요. 예를 들어 250만원이면 2,500,000을 넣어요. 칸 아래에 읽는 법(250만원)이 나와요.',
    q: '세전이에요, 세후예요?',
    a: '세전이에요. 최근 1년 소득을 12로 나눈 월평균으로 적어 주세요. 소득이 없으면 0이에요.',
    link: { url: SITES.tax, text: '홈택스에서 소득금액증명 확인하기', hint: '로그인하면 바로 소득금액증명 화면이 나와요' },
  },
  TOTAL_ASSETS: {
    ask: '본인 명의와 세대 합산 총자산을 각각 원 단위로 입력해 주세요. 세대원의 자산을 알기 어렵다면 세대 합산은 ‘모름’으로 둘 수 있어요.',
    q: '무엇을 더해요?',
    a: '부동산, 자동차, 예금·적금, 주식 등 금융자산을 모두 더하고 빚은 빼지 않아요. 세대는 가구원 전체를 더한 값이에요.',
    link: { url: SITES.myhome, text: '마이홈 자가진단에서 자산 기준 확인하기', hint: '시작하기 → 문항에 소득·자산을 넣으면 신청할 수 있는 주택을 알려 줘요' },
  },
  CAR_VALUE: {
    ask: '본인 명의와 세대 합산 자동차 가액을 각각 원 단위로 입력해 주세요. 세대원의 차량 가액을 알기 어렵다면 세대 합산은 ‘모름’으로 둘 수 있어요.',
    q: '중고차 값은 어떻게 알아요?',
    a: '보험개발원 차량기준가액으로 봐요. 차가 없으면 0을 적어 주세요.',
    link: { url: SITES.kidi, text: '보험개발원에서 차량기준가액 확인하기', hint: '국산·외산 고르기 → 제조사·차명·연식 넣기 (자동차등록증 보고 입력)' },
  },
}