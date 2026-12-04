<template>
  <div class="page">
    <div class="container">
      <div class="page-head">
        <div>
          <h1 class="page-title">공고 찾기</h1>
          <p class="page-desc">LH·SH 임대 공고를 확인하고, 궁금한 조건은 챗봇에게 물어보세요.</p>
        </div>
        <label class="search">
          <AppIcon name="search" />
          <span class="sr-only">공고 검색</span>
          <input v-model.trim="q" class="input" type="search" placeholder="공고명으로 찾기">
        </label>
      </div>

      <div v-if="loaded && hasProfile === false" class="callout callout--warn" style="margin-bottom:16px">
        <AppIcon name="alert" />
        <div><b>추가 정보를 넣으면 판정 결과가 보여요.</b><br>소득·자산 같은 8가지만 넣으면 돼요.</div>
        <RouterLink class="btn btn--primary btn--sm callout__act" to="/my?go=me-profile">my에서 입력하기</RouterLink>
      </div>

      <!-- 추천 TOP 3: 판정을 다 불러온 뒤에만 보여 줘요 (추가 정보가 없으면 전부 '확인 필요'라 추천할 게 없어요) -->
      <NoticeRecommend v-if="hasProfile && judgmentState === 'done'" :judgments="judgments" />

      <!-- 필터 (지역은 시·도까지만: 공고의 지역이 시·도 단위라서) -->
      <div class="toolbar">
        <select v-model="type" class="select" aria-label="공급 유형">
          <option value="">공급 유형 전체</option>
          <option v-for="t in typeOptions" :key="t" :value="t">{{ t }}</option>
        </select>
        <select v-model="region" class="select" aria-label="지역">
          <option value="">지역 전체</option>
          <option v-for="r in regionOptions" :key="r.region" :value="r.region">{{ r.region }} ({{ r.openCount }})</option>
        </select>
        <!-- 내 판정으로 모아 보기 (판정을 다 불러온 뒤에만). 개수는 지금 고른 유형 · 지역 안의 공고 수 -->
        <div v-if="judgmentState === 'done'" class="tabs" role="group" aria-label="내 판정으로 모아 보기">
          <button v-for="t in VERDICT_TABS" :key="t.key" type="button" class="tabs__b" :class="{ 'is-on': verdict === t.key }"
                  :aria-pressed="verdict === t.key" @click="verdict = t.key">
            {{ t.label }} <small v-if="searchReady">{{ verdictCounts[t.key] }}</small>
          </button>
        </div>
      </div>

      <!-- 불러오기 실패 / 불러오는 중 / 결과 없음 / 목록 -->
      <p v-if="shownError" class="text-error" role="alert">{{ shownError }}</p>
      <p v-else-if="shownLoading" class="mute">공고를 불러오는 중이에요...</p>
      <div v-else-if="!list.length" class="card">
        <div class="empty">
          <AppIcon name="search" />
          <b>조건에 맞는 공고가 없어요</b>검색어나 필터를 바꿔 보세요.<br>
          <button type="button" class="btn btn--secondary btn--sm" @click="resetFilters">필터 지우기</button>
        </div>
      </div>
      <div v-else class="card nlist">
        <div class="nlist__head"><span>마감</span><span>공고</span><span>공고 상태</span><span>내 판정</span><span></span></div>
        <RouterLink v-for="n in list" :key="n.noticeId" class="nrow" :to="`/notices/${n.noticeId}`">
          <div class="nrow__d">
            <DdayBadge v-if="n.applyEndDate" :end="n.applyEndDate" />
            <small>{{ n.applyStartDate && n.applyEndDate ? period(n.applyStartDate, n.applyEndDate) : '일정 미정' }}</small>
          </div>
          <div style="min-width:0">
            <div class="nrow__tags"><NoticeTags :notice="n" /></div>
            <div class="nrow__title">{{ n.title }}</div>
            <div class="nrow__org">{{ n.region }}</div>
          </div>
          <div class="nrow__ch">{{ n.status || '미정' }}</div>
          <!-- 내 판정 (API 15 전체 공고 판정): 신청 가능 / 확인 필요 / 신청 불가 배지 -->
          <div class="nrow__v">
            <span v-if="hasProfile === false" class="lock"><AppIcon name="list-check" />추가 정보 필요</span>
            <span v-else-if="verdictOf(n)" class="badge" :class="verdictOf(n).badge">{{ verdictOf(n).label }}</span>
            <span v-else-if="judgmentState === 'error'" class="lock"><AppIcon name="alert" />판정을 못 불러왔어요</span>
            <span v-else-if="judgmentState === 'loading'" class="lock"><AppIcon name="clock" />판정 중...</span>
            <span v-else class="lock">-</span>
          </div>
          <AppIcon name="chevron-right" />
        </RouterLink>
      </div>
      <!-- 검색 · 판정 모아 보기 중에는 모든 쪽에서 고른 결과를 한 번에 보여 줘서 쪽 버튼 대신 건수를 보여 줘요 -->
      <div v-if="filtering && !shownLoading && list.length" class="nlist__foot">
        <span>전체 공고에서 {{ list.length }}건 찾았어요</span>
      </div>
      <div v-else-if="!filtering && totalPages > 1" class="nlist__foot" aria-label="공고 목록 페이지">
        <button class="btn btn--soft btn--sm" type="button" :disabled="!loaded || page <= 1" @click="page--">이전</button>
        <span>{{ page }} / {{ totalPages }}</span>
        <button class="btn btn--soft btn--sm" type="button" :disabled="!loaded || page >= totalPages" @click="page++">다음</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import AppIcon from '../../components/common/AppIcon.vue'
import DdayBadge from '../../components/notice/DdayBadge.vue'
import NoticeTags from '../../components/notice/NoticeTags.vue'
import NoticeRecommend from '../../components/notice/NoticeRecommend.vue'
import { getNotices, getRegionCounts } from '../../api/notice'
import { getProfile } from '../../api/profile'
import { getJudgments } from '../../api/judgment'
import { SUPPLY_TYPES } from '../../constants/regions'
import { JUDGMENT_STATUS } from '../../constants/judgment'
import { period } from '../../utils/format'

const notices = ref([])
const loaded = ref(false)
const loadError = ref('')
const hasProfile = ref(null)
const page = ref(1)
const totalPages = ref(0)
const q = ref('')
const type = ref('')
const region = ref('')
const regionOptions = ref([]) // 지역 목록 (API 10): [{ region, openCount, totalCount }]
const typeOptions = SUPPLY_TYPES

// 내 판정 (API 15): 공고 번호 → 판정 상태 (예: { 6: 'ELIGIBLE', 5: 'NEEDS_REVIEW' })
// 전체 공고 판정은 페이지 나눔 없이 한 번에 오니까, 화면을 열 때 한 번만 불러서 공고 번호로 찾아 써요
const judgments = ref({})
const judgmentState = ref('loading') // 'loading' 불러오는 중 / 'done' 다 불러옴 / 'error' 실패

// 공고 하나의 판정 배지 { label, badge } (판정이 아직 없으면 undefined)
const verdictOf = (notice) => JUDGMENT_STATUS[judgments.value[notice.noticeId]]

// 검색: 지금 보는 쪽만 찾으면 다른 쪽 공고가 안 나와서(예: 23번째 공고는 2쪽), 검색어가 있으면 모든 쪽을 받아서 찾아요
const allNotices = ref([]) // 검색할 때 쓰는 지금 필터의 전체 공고
const allKey = ref('')     // allNotices를 받은 필터 (유형|지역). 필터가 바뀌면 다시 받아요
const searchError = ref('')
const searching = computed(() => q.value.length > 0)

// 내 판정으로 모아 보기: '' 전체 / ELIGIBLE 신청 가능 / NEEDS_REVIEW 확인 필요 / INELIGIBLE 신청 불가
const VERDICT_TABS = [{ key: '', label: '전체' }, ...Object.entries(JUDGMENT_STATUS).map(([key, v]) => ({ key, label: v.label }))]
const verdict = ref('')
// 검색어가 있거나 판정 탭을 고르면 모든 쪽에서 골라요 (2쪽에 있는 공고도 빠지지 않게)
const filtering = computed(() => searching.value || verdict.value !== '')
// 모든 쪽 공고가 필요한 때: 검색 · 모아 보기 중이거나, 판정이 있어서 탭 옆 개수를 보여 줄 때
const needAll = computed(() => searching.value || judgmentState.value === 'done')
const filterKey = computed(() => `${type.value}|${region.value}`)
const searchReady = computed(() => allKey.value === filterKey.value)

// 화면에 보여 줄 상태: 검색 중이면 전체 공고 기준, 아니면 지금 쪽 기준
const shownError = computed(() => (filtering.value ? searchError.value : loadError.value))
const shownLoading = computed(() => (filtering.value ? !searchReady.value : !loaded.value))

const list = computed(() => {
  if (!filtering.value) return notices.value
  if (!searchReady.value) return []
  const word = q.value.toLowerCase()
  return allNotices.value.filter((notice) => notice.title.toLowerCase().includes(word)
    && (!verdict.value || judgments.value[notice.noticeId] === verdict.value))
})

// 탭 옆 개수: 지금 고른 유형 · 지역의 모든 공고 중 판정별 수 (검색어와는 상관없이)
const verdictCounts = computed(() => {
  const counts = { '': allNotices.value.length, ELIGIBLE: 0, NEEDS_REVIEW: 0, INELIGIBLE: 0 }
  for (const notice of allNotices.value) {
    const status = judgments.value[notice.noticeId]
    if (status in counts) counts[status]++
  }
  return counts
})

// 날짜는 'YYYY-MM-DD'까지만 써요 (마감 배지 · 기간 표시)
const toRow = (notice) => ({
  ...notice,
  applyStartDate: notice.applyStartDate?.slice(0, 10),
  applyEndDate: notice.applyEndDate?.slice(0, 10),
})

function resetFilters() {
  q.value = ''
  type.value = ''
  region.value = ''
  verdict.value = ''
}

// 지역 목록 (API 10): 공급 유형을 바꾸면 그 유형에 있는 지역과 공고 수로 다시 받아요
// 예전에는 '서울'처럼 짧은 이름을 보냈는데, DB에는 '서울특별시'로 저장돼 있어서 하나도 안 찾아졌어요
watch(type, async (supplyType, _, onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  try {
    const { data } = await getRegionCounts(supplyType)
    if (!current) return
    regionOptions.value = Array.isArray(data) ? data.filter((r) => r.openCount > 0) : [] // 배열이 아니면 프록시가 빠져 화면 HTML이 온 것
    // 고른 지역이 이 유형에는 없으면 '지역 전체'로 되돌려요
    if (region.value && !regionOptions.value.some((r) => r.region === region.value)) region.value = ''
  } catch {
    if (current) regionOptions.value = []
  }
}, { immediate: true })

watch([type, region], () => { page.value = 1 })
watch([type, region, page], async ([supplyType, selectedRegion, currentPage], _, onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  loaded.value = false
  loadError.value = ''
  try {
    const { data } = await getNotices({ supplyType, region: selectedRegion, page: currentPage })
    if (!current) return
    notices.value = data.notices.map(toRow)
    totalPages.value = data.totalPages
  } catch (error) {
    if (current) loadError.value = error.message || '공고를 불러오지 못했어요.'
  } finally {
    if (current) loaded.value = true
  }
}, { immediate: true })

// 검색어가 생기거나 판정을 다 불러오면(또는 그 상태에서 필터를 바꾸면) 지금 필터의 모든 쪽을 한 번 받아 둬요
// 한 번 받은 뒤에는 글자를 더 치거나 탭을 바꿔도 다시 부르지 않아요. 공고 목록 API는 한 번에 50개까지 줘요
watch([needAll, filterKey], async ([on, key], _, onCleanup) => {
  if (!on || allKey.value === key) return
  let current = true
  onCleanup(() => { current = false })
  searchError.value = ''
  try {
    const rows = []
    for (let p = 1, total = 1; p <= total; p++) {
      const { data } = await getNotices({ supplyType: type.value, region: region.value, page: p, size: 50 })
      if (!current) return
      rows.push(...data.notices.map(toRow))
      total = data.totalPages
    }
    allNotices.value = rows
    allKey.value = key
  } catch (error) {
    if (current) searchError.value = error.message || '공고를 불러오지 못했어요.'
  }
})

onMounted(async () => {
  const profile = await getProfile().catch(() => null)
  hasProfile.value = !!profile?.data
  if (!hasProfile.value) return // 추가 정보가 없으면 판정해도 전부 '확인 필요'라서 부르지 않아요

  // 전체 공고 판정을 불러와서 공고 번호로 찾기 쉽게 바꿔 둬요
  try {
    const { data } = await getJudgments()
    // 배열이 아니면 백엔드가 아닌 곳의 응답(예: 프록시 설정이 빠져 화면 HTML이 옴)이라 실패로 봐요
    if (!Array.isArray(data)) throw new Error('판정 응답이 목록이 아니에요')
    judgments.value = Object.fromEntries(data.map((j) => [j.noticeId, j.status]))
    judgmentState.value = 'done'
  } catch {
    judgmentState.value = 'error'
  }
})
</script>