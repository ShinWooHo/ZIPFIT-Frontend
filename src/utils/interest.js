// 관심 지역·유형(API 38~40)을 화면 값 ↔ 서버 값으로 바꾸고, 고른 대로 서버에 저장하는 함수
// 회원가입(SignupView)과 my 알림 구역(AlarmSection)이 같이 써요
import { PROVINCES } from '../constants/regions'
import { addInterest, deleteInterest, getInterests } from '../api/notification'

// 화면(RegionPicker) 값 → 서버 값
// '서울' → '서울', '경기 전체' → '경기', '경기 화성시' → '화성시'
// 서버(RegionCatalog)는 '서울' · '경기' 같은 시·도 이름이나 '화성시' 같은 시 이름만 받아요
export function toServerRegion(pickerValue) {
  const [province, city] = pickerValue.split(' ')
  if (!city) return province
  return city === '전체' ? province : city
}

// 서버 값 → 화면(RegionPicker) 값 (위와 반대)
// '서울' → '서울', '경기' → '경기 전체', '화성시' → '경기 화성시'
export function toPickerRegion(serverRegion) {
  if (PROVINCES[serverRegion]) return `${serverRegion} 전체`
  for (const [province, cities] of Object.entries(PROVINCES)) {
    if (cities.includes(serverRegion)) return `${province} ${serverRegion}`
  }
  return serverRegion // 특별시·광역시는 그대로 ('광주' = 광주광역시, 경기 광주시는 '광주시'라서 안 헷갈려요)
}

// 서버 목록(GET 38) → 화면에서 고른 값 { regions, types }
// 'ALL'(전체) 줄은 화면에 고르는 곳이 없어서 빼요 (아무것도 안 고르면 어차피 전부 받아요)
export function toSelection(interests) {
  const regions = []
  const types = []
  for (const it of interests) {
    if (it.region && it.region !== 'ALL') regions.push(toPickerRegion(it.region))
    if (it.supplyType && it.supplyType !== 'ALL') types.push(it.supplyType)
  }
  return { regions, types }
}

// 화면에서 고른 대로 서버를 맞춰요: 뺀 것은 삭제(40), 새로 고른 것은 등록(39)
// current: 서버에 지금 있는 목록(GET 38 결과). 끝나면 서버에 저장된 최종 목록을 돌려줘요
export async function syncInterests({ regions, types }, current = []) {
  const wantRegions = new Set(regions.map(toServerRegion))
  const wantTypes = new Set(types)

  // 1) 서버에는 있는데 화면에서 뺀 것 → 삭제
  for (const it of current) {
    const keep = it.region ? wantRegions.has(it.region) : wantTypes.has(it.supplyType)
    if (!keep) await deleteInterest(it.interestId)
  }

  // 2) 화면에서 새로 고른 것 → 등록 (이미 서버에 있는 건 건너뛰어요. 같은 걸 또 보내면 409)
  const savedRegions = new Set(current.filter((it) => it.region).map((it) => it.region))
  const savedTypes = new Set(current.filter((it) => it.supplyType).map((it) => it.supplyType))
  for (const region of wantRegions) {
    if (!savedRegions.has(region)) await addInterest({ region })
  }
  for (const supplyType of wantTypes) {
    if (!savedTypes.has(supplyType)) await addInterest({ supplyType })
  }

  // 3) 서버가 실제로 저장한 목록을 다시 받아서 돌려줘요
  const res = await getInterests()
  return res.data ?? []
}