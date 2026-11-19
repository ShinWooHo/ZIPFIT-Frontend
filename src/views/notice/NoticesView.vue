<template>
  <div class="page">
    <div class="container">
      <div class="page-head">
        <div>
          <h1 class="page-title">공고 찾기</h1>
          <p class="page-desc">LH·SH에서 모집 중인 임대 공고예요. 공고를 누르면 조건과 판정 결과를 볼 수 있어요.</p>
        </div>
        <label class="search">
          <AppIcon name="search" />
          <span class="sr-only">공고 검색</span>
          <input v-model.trim="q" class="input" type="search" placeholder="공고명, 지역, 공고번호로 찾기">
        </label>
      </div>

      <!-- 판정이 안 보이는 이유 안내 (로그인·추가 정보 저장 여부는 실제 값). 다 확인한 뒤에 보여 줘요 (다른 안내가 잠깐 보였다 바뀌지 않게) -->
      <div v-if="loaded && viewer === 'guest'" class="callout" style="margin-bottom:16px">
        <AppIcon name="info" />
        <div><b>로그인하면 공고마다 내 판정 결과가 보여요.</b><br>지금은 공고 목록만 볼 수 있어요.</div>
        <RouterLink class="btn btn--primary btn--sm callout__act" to="/login?redirect=/notices">로그인</RouterLink>
      </div>
      <div v-else-if="loaded && viewer === 'noinfo'" class="callout callout--warn" style="margin-bottom:16px">
        <AppIcon name="alert" />
        <div><b>추가 정보를 넣으면 판정 결과가 보여요.</b><br>소득·자산 같은 8가지만 넣으면 돼요.</div>
        <RouterLink class="btn btn--primary btn--sm callout__act" to="/my?go=me-profile">my에서 입력하기</RouterLink>
      </div>

      <!-- 필터 (지역은 시·도까지만: 공고의 지역이 시·도 단위라서) -->
      <div class="toolbar">
        <select v-model="type" class="select" aria-label="공급 유형">
          <option value="">공급 유형 전체</option>
          <option v-for="t in typeOptions" :key="t" :value="t">{{ t }}</option>
        </select>
        <select v-model="region" class="select" aria-label="지역">
          <option value="">지역 전체</option>
          <option v-for="r in REGIONS" :key="r" :value="r">{{ r }}</option>
        </select>
        <select v-model="target" class="select" aria-label="계층">
          <option value="">계층 전체</option>
          <option v-for="t in targetOptions" :key="t" :value="t">{{ t }}</option>
        </select>
      </div>

      <!-- 불러오기 실패 / 불러오는 중 / 결과 없음 / 목록 -->
      <p v-if="loadError" class="text-error" role="alert">{{ loadError }}</p>
      <p v-else-if="!loaded" class="mute">공고를 불러오는 중이에요...</p>
      <div v-else-if="!list.length" class="card">
        <div class="empty">
          <AppIcon name="search" />
          <b>조건에 맞는 공고가 없어요</b>검색어나 필터를 바꿔 보세요.<br>
          <button type="button" class="btn btn--secondary btn--sm" @click="resetFilters">필터 지우기</button>
        </div>
      </div>
      <div v-else class="card nlist">
        <div class="nlist__head"><span>마감</span><span>공고</span><span>신청 방법</span><span>내 판정</span><span></span></div>
        <RouterLink v-for="n in list" :key="n.noticeId" class="nrow" :to="`/notices/${n.noticeId}`">
          <div class="nrow__d">
            <DdayBadge :end="n.applyEndDate" />
            <small>{{ period(n.applyStartDate, n.applyEndDate) }}</small>
          </div>
          <div style="min-width:0">
            <div class="nrow__tags"><NoticeTags :notice="n" /></div>
            <div class="nrow__title">{{ n.title }}</div>
            <div class="nrow__org">{{ n.source }} · {{ place(n) }} · <span class="num">{{ n.supplyCount.toLocaleString('ko-KR') }}호</span></div>
          </div>
          <div class="nrow__ch">{{ n.applyChannels.join(' · ') }}</div>
          <!-- 내 판정: 판정 API(14번)가 아직 없어서 2단계에서 예시로 채워요 -->
          <div class="nrow__v">
            <span v-if="viewer === 'guest'" class="lock"><AppIcon name="lock" />로그인 후 확인</span>
            <span v-else-if="viewer === 'noinfo'" class="lock"><AppIcon name="list-check" />추가 정보 필요</span>
            <span v-else class="lock"><AppIcon name="clock" />판정 준비 중</span>
          </div>
          <AppIcon name="chevron-right" />
        </RouterLink>
        <div class="nlist__foot">
          <span>총 <b class="num">{{ list.length }}</b>건 · 마감 빠른 순</span>
          <span class="num">기준일 {{ todayText }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import AppIcon from '../../components/common/AppIcon.vue'
import DdayBadge from '../../components/notice/DdayBadge.vue'
import NoticeTags from '../../components/notice/NoticeTags.vue'
import { getNotices } from '../../api/notice'
import { getProfile } from '../../api/profile'
import { METROS, PROVINCES, SUPPLY_TYPES } from '../../constants/regions'
import { useAuthStore } from '../../stores/auth'
import { period } from '../../utils/format'

const auth = useAuthStore()

const notices = ref([])       // 공고 (지금은 예시 데이터)
const loaded = ref(false)     // 공고와 추가 정보를 다 확인했는지
const loadError = ref('')
const hasProfile = ref(false) // 추가 정보를 저장했는지 (실제 API로 확인)

// 검색어·필터
const q = ref('')
const type = ref('')
const region = ref('')
const target = ref('')

// 지역 필터: 특별시·광역시 + 도
const REGIONS = [...METROS, ...Object.keys(PROVINCES)]

// 판정을 볼 수 있는지: 비회원(guest) / 추가 정보 없음(noinfo) / 다 있음(ready)
const viewer = computed(() => (!auth.isLoggedIn ? 'guest' : !hasProfile.value ? 'noinfo' : 'ready'))

// 필터 선택지: 공급 유형은 8종 순서대로 지금 공고에 있는 것만, 계층은 공고에 있는 것
const typeOptions = computed(() => SUPPLY_TYPES.filter((t) => notices.value.some((n) => n.supplyType === t)))
const targetOptions = computed(() => [...new Set(notices.value.map((n) => n.target))])

// '화성시'처럼 시·도가 빠진 지역은 앞에 시·도를 붙여요 ('경기 화성시')
const place = (n) => (n.area.startsWith(n.region) ? n.area : `${n.region} ${n.area}`)

// 검색어·필터로 거르고, 마감 빠른 순으로
const list = computed(() => {
  const word = q.value.toLowerCase()
  return notices.value
    .filter((n) => !word || [n.title, n.source, n.noticeNo, n.region, n.area].join(' ').toLowerCase().includes(word))
    .filter((n) => (!type.value || n.supplyType === type.value)
      && (!region.value || n.region === region.value)
      && (!target.value || n.target === target.value))
    .sort((a, b) => a.applyEndDate.localeCompare(b.applyEndDate) || a.noticeId - b.noticeId)
})

function resetFilters() {
  q.value = ''
  type.value = ''
  region.value = ''
  target.value = ''
}

// 기준일 (오늘) 'YYYY.MM.DD'
const now = new Date()
const todayText = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`

onMounted(async () => {
  try {
    const res = await getNotices() // 지금은 예시 데이터 (공고 API 8번이 생기면 api/notice.js만 바꿔요)
    notices.value = res.data
  } catch (err) {
    loadError.value = err.message || '공고를 불러오지 못했어요.'
  }

  // 로그인했으면 추가 정보를 저장했는지 실제 API로 확인해요 (판정을 보여 줄지 정하려고)
  if (auth.isLoggedIn) {
    try {
      const p = await getProfile()
      hasProfile.value = !!p.data // 저장 전이면 data가 없어요
    } catch {
      hasProfile.value = false
    }
  }

  loaded.value = true // 공고와 추가 정보를 다 확인한 뒤에 화면을 그려요
})
</script>