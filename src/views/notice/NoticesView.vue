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
          <input v-model.trim="q" class="input" type="search" placeholder="현재 페이지에서 공고명 찾기">
        </label>
      </div>

      <div v-if="loaded && hasProfile === false" class="callout callout--warn" style="margin-bottom:16px">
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
          <!-- 내 판정: 판정 API(14번)가 아직 없어서 2단계에서 예시로 채워요 -->
          <div class="nrow__v">
            <span v-if="hasProfile === false" class="lock"><AppIcon name="list-check" />추가 정보 필요</span>
            <span v-else class="lock"><AppIcon name="clock" />판정 준비 중</span>
          </div>
          <AppIcon name="chevron-right" />
        </RouterLink>
      </div>
      <div v-if="totalPages > 1" class="nlist__foot" aria-label="공고 목록 페이지">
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
import { getNotices } from '../../api/notice'
import { getProfile } from '../../api/profile'
import { METROS, PROVINCES, SUPPLY_TYPES } from '../../constants/regions'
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
const REGIONS = [...METROS, ...Object.keys(PROVINCES)]
const typeOptions = SUPPLY_TYPES

const list = computed(() => {
  const word = q.value.toLowerCase()
  return notices.value.filter((notice) => notice.title.toLowerCase().includes(word))
})

function resetFilters() {
  q.value = ''
  type.value = ''
  region.value = ''
}

watch([type, region], () => { page.value = 1 })
watch([type, region, page], async ([supplyType, selectedRegion, currentPage], _, onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  loaded.value = false
  loadError.value = ''
  try {
    const { data } = await getNotices({ supplyType, region: selectedRegion, page: currentPage })
    if (!current) return
    notices.value = data.notices.map((notice) => ({
      ...notice,
      applyStartDate: notice.applyStartDate?.slice(0, 10),
      applyEndDate: notice.applyEndDate?.slice(0, 10),
    }))
    totalPages.value = data.totalPages
  } catch (error) {
    if (current) loadError.value = error.message || '공고를 불러오지 못했어요.'
  } finally {
    if (current) loaded.value = true
  }
}, { immediate: true })

onMounted(async () => {
  const profile = await getProfile().catch(() => null)
  hasProfile.value = !!profile?.data
})
</script>
