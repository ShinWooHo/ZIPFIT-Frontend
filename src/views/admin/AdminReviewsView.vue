<template>
  <div>
    <div class="page-head">
      <div>
        <h1 class="page-title">공고 검수</h1>
        <p class="page-desc">AI가 뽑은 조건을 공고문 원문과 대조해서 고치거나 승인해요.</p>
      </div>
    </div>

    <!-- '공개' 대신 '승인(판정에 쓰임)'으로 써요: 승인 전 공고도 공고 찾기에는 보이고 판정만 확인 필요로 나와요 (docs/07 11-20) -->
    <div v-if="tab === 'REVIEW_REQUIRED'" class="callout" style="margin-bottom:16px">
      <AppIcon name="info" />
      <div>
        <b>관리자가 확인할 공고예요.</b>
        승인해야 사용자 판정에 쓰여요. 검증을 통과한 LH 공고는 자동으로 승인되고, SH 공고와 검증 · 추출에 실패한 공고가 여기로 와요.
      </div>
    </div>

    <div class="toolbar">
      <div class="search">
        <AppIcon name="search" />
        <label class="sr-only" for="adm-q">공고명으로 찾기</label>
        <input id="adm-q" v-model="q" class="input" placeholder="공고명으로 찾기" autocomplete="off">
      </div>
      <select v-model="src" class="select" aria-label="출처">
        <option value="">출처 전체</option>
        <option>LH</option>
        <option>SH</option>
      </select>
      <!-- 탭: 확인 필요 / 승인됨 ('추출 대기' 탭은 11-26 결정으로 없앴어요) -->
      <div class="tabs" role="group" aria-label="공고 상태">
        <RouterLink v-for="t in TABS" :key="t.key" class="tabs__b" :class="{ 'is-on': tab === t.key }"
                    :to="{ query: { tab: t.key } }" :aria-current="tab === t.key ? 'page' : undefined">
          {{ t.label }} <small>{{ lists[t.key].length }}</small>
        </RouterLink>
      </div>
    </div>

    <section class="card nlist">
      <p v-if="loading" class="empty">불러오는 중이에요</p>
      <div v-else-if="error" class="empty">
        <AppIcon name="alert" /><b>불러오지 못했어요</b>{{ error }}
        <br><button type="button" class="btn btn--secondary btn--sm" @click="load">다시 시도</button>
      </div>
      <div v-else-if="!shown.length" class="empty">
        <AppIcon :name="filtered ? 'search' : 'check'" />
        <b>{{ filtered ? '조건에 맞는 공고가 없어요' : tab === 'APPROVED' ? '승인된 공고가 없어요' : '확인할 공고가 없어요' }}</b>
        {{ filtered ? '검색어나 출처를 바꿔 보세요.' : '' }}
      </div>
      <template v-else>
        <div class="rlist__head">
          <span>공고</span><span>{{ isReview ? '확인 이유' : '승인' }}</span><span>{{ isReview ? '남은 조건' : '조건' }}</span><span>접수 시작</span><span></span>
        </div>
        <RouterLink v-for="n in shown" :key="n.noticeId" class="rrow" :to="`/admin/reviews/${n.noticeId}`">
          <div class="rrow__main">
            <div class="nrow__tags">
              <span class="tag tag--brand">{{ n.source }}</span>
              <span class="tag tag--type">{{ n.supplyType || '유형 추출 전' }}</span>
              <span v-if="n.originalNoticeId" class="tag tag--line">정정공고</span>
            </div>
            <div class="nrow__title">{{ n.title }}</div>
            <div class="nrow__org">
              <!-- 출처 · 지역(공고 상세 8번) · 게시일. 없는 칸은 빼요 -->
              {{ n.source === 'SH' ? 'SH 관리자 등록' : 'LH 자동 수집' }}<template v-if="n.region"> · {{ n.region }}</template><template v-if="n.collectedAt"> · 게시 {{ monthDay(n.collectedAt.slice(0, 10)) }}</template>
            </div>
          </div>

          <!-- 확인 이유: 추출 실패(조건 없음)는 빨간 X, 검증 실패는 노란 ! -->
          <div class="rrow__why">
            <span v-if="isReview" class="why" :class="{ 'why--no': !n.ruleCount }">
              <AppIcon :name="n.ruleCount ? 'alert' : 'x'" />{{ n.reviewReason }}
            </span>
            <template v-else>
              <span class="sub">{{ n.approvedBy === 'AUTO' ? '자동 승인' : `관리자 승인 · ${n.approvedBy}` }}</span>
              <small class="mute num">{{ fmtAt(n.approvedAt) }}</small>
            </template>
          </div>

          <div class="rrow__cnt">
            <span class="rrow__lbl">{{ isReview ? '남은 조건' : '조건' }} </span>
            <template v-if="!isReview">{{ n.ruleCount }}개</template>
            <span v-else-if="!n.ruleCount" class="mute">조건 없음</span>
            <b v-else-if="n.warnCount">{{ n.warnCount }}개</b>
            <span v-else class="res res--met"><AppIcon name="check" />없음</span>
          </div>

          <div class="rrow__d">
            <span :class="startBadge(n, !isReview).cls">{{ startBadge(n, !isReview).text }}</span>
            <small v-if="n.applyStartDate">{{ monthDay(n.applyStartDate) }} 시작</small>
          </div>
          <AppIcon name="chevron-right" />
        </RouterLink>
        <div class="nlist__foot">
          <span>{{ shown.length }}건</span>
          <span>{{ isReview ? '승인해야 사용자 판정에 쓰여요' : '조건을 고치면 판정에 바로 반영돼요' }}</span>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '../../components/common/AppIcon.vue'
import { getReviews } from '../../api/admin'
import { byApplyStart, fmtAt, startBadge } from '../../constants/admin'
import { monthDay } from '../../utils/format'

// '승인됨' 탭은 뺐어요: 승인된 공고 목록 API가 없어요 (승인된 공고는 공고 찾기에서 볼 수 있어요)
const TABS = [
  { key: 'REVIEW_REQUIRED', label: '확인 필요' },
]

const route = useRoute()
// 탭은 주소(?tab=APPROVED)에 둬요. 상세에서 '공고 검수'로 돌아올 때 보던 탭으로 오게
const tab = computed(() => (route.query.tab === 'APPROVED' ? 'APPROVED' : 'REVIEW_REQUIRED'))
const isReview = computed(() => tab.value === 'REVIEW_REQUIRED')

const lists = reactive({ REVIEW_REQUIRED: [], APPROVED: [] }) // 탭 숫자 때문에 두 목록 다 받아요
const loading = ref(true)
const error = ref('')
const q = ref('')    // 공고명 검색어
const src = ref('')  // 출처 (LH / SH / 전체)

async function load() {
  loading.value = true
  error.value = ''
  try {
    // 남은 조건 수를 보여 주려고 공고마다 상세도 같이 불러요 (withCounts)
    const r = await getReviews('REVIEW_REQUIRED', { withCounts: true })
    lists.REVIEW_REQUIRED = r.data
  } catch (e) {
    error.value = e.message || '잠시 후 다시 시도해 주세요.'
  } finally {
    loading.value = false
  }
}
onMounted(load)

const filtered = computed(() => !!(q.value.trim() || src.value))

// 보여 줄 목록: 검색 · 출처로 거르고, 확인 필요는 접수 시작이 가까운 순 · 승인됨은 마감이 가까운 순
const shown = computed(() => {
  const word = q.value.trim()
  const list = lists[tab.value].filter((n) => (!src.value || n.source === src.value) && (!word || n.title.includes(word)))
  if (isReview.value) return list.sort(byApplyStart)
  return list.sort((a, b) => (a.applyEndDate ?? '9999').localeCompare(b.applyEndDate ?? '9999') || a.noticeId - b.noticeId)
})
</script>