<template>
  <!-- 추천 TOP 3: 신청 가능한 공고 중 내 순위가 높은 순, 같으면 마감이 가까운 순 (판정 · 순위 모두 코드 규칙) -->
  <section class="card rec">
    <div class="card__head">
      <div>
        <h2 class="card__title">나에게 맞는 공고 TOP 3</h2>
        <p class="card__desc">신청 가능한 공고 중 내 순위가 높은 순, 같으면 마감이 가까운 순이에요</p>
      </div>
      <button type="button" class="btn btn--ghost btn--sm" :aria-expanded="showForm" @click="showForm = !showForm">
        <AppIcon name="list-check" />순위 반영하기
      </button>
    </div>

    <!-- 순위 계산에 쓰는 값. 서버에 저장하지 않고 이 브라우저 창에만 기억해요 (창을 닫으면 지워져요) -->
    <form v-if="showForm" class="rec__form" @submit.prevent="apply">
      <label class="field">
        <span class="field__label">주민등록상 거주지<span class="opt">선택</span></span>
        <input v-model="residence" class="input" type="text" maxlength="100" placeholder="예: 서울특별시 금천구 독산동">
      </label>
      <label class="field">
        <span class="field__label">청약통장 납입 횟수<span class="opt">선택</span></span>
        <div class="input-row">
          <input v-model.number="subscriptionCount" class="input" type="number" min="0" max="1000" step="1">
          <span class="rec__unit">회</span>
        </div>
      </label>
      <button class="btn btn--primary" type="submit" :disabled="state === 'loading'">순위 반영</button>
    </form>
    <p v-if="inputError" class="rec__msg field__msg is-error">{{ inputError }}</p>

    <p v-if="state === 'loading'" class="rec__msg mute">추천 공고를 고르는 중이에요...</p>
    <p v-else-if="state === 'error'" class="rec__msg mute">추천 공고를 불러오지 못했어요.</p>
    <div v-else-if="!top.length" class="rec__msg">
      <b>지금 신청 가능한 공고가 없어요.</b>
      <template v-if="reviewCount"> 확인 필요 공고 {{ reviewCount }}개는 공고 상세의 추가 질문에 답하면 신청 가능으로 바뀔 수 있어요.</template>
    </div>
    <ol v-else class="rec__list">
      <li v-for="(r, i) in top" :key="r.notice.noticeId">
        <RouterLink class="rec__item" :to="`/notices/${r.notice.noticeId}`">
          <span class="rec__no">{{ i + 1 }}</span>
          <div class="rec__main">
            <div class="rec__tags"><NoticeTags :notice="r.notice" /></div>
            <div class="rec__title">{{ r.notice.title }}</div>
            <div class="rec__why">
              <span v-for="w in r.reasons" :key="w.text" class="badge" :class="w.badge">{{ w.text }}</span>
            </div>
          </div>
          <AppIcon name="chevron-right" />
        </RouterLink>
      </li>
    </ol>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import AppIcon from '../common/AppIcon.vue'
import NoticeTags from './NoticeTags.vue'
import { readRecommendInput, saveRecommendInput, useRecommend } from '../../composables/useRecommend'

// 공고 번호 → 판정 상태 (공고 목록 화면이 불러 둔 전체 공고 판정, API 15)
const props = defineProps({
  judgments: { type: Object, required: true },
})

// 고르는 기준은 useRecommend.js 한 곳에 있어요 (홈 '나에게 맞는 공고'와 같은 결과)
const { top, inputError, loadCandidates, applyRanks } = useRecommend()

const state = ref('loading')
const showForm = ref(false)
const saved = readRecommendInput()
const residence = ref(saved.residence ?? '')
const subscriptionCount = ref(saved.subscriptionCount ?? '')
const input = () => ({ residence: residence.value, subscriptionCount: subscriptionCount.value })

// 확인 필요 공고 수 (신청 가능 공고가 없을 때 안내에 써요)
const reviewCount = computed(() => Object.values(props.judgments).filter((s) => s === 'NEEDS_REVIEW').length)

// 순위 반영: 넣은 값을 이 창에 기억해 두고(홈에서도 같은 값으로 계산) 순위를 다시 계산해요
async function apply() {
  saveRecommendInput(input())
  state.value = 'loading'
  await applyRanks(input())
  state.value = 'done'
}

onMounted(async () => {
  try {
    await loadCandidates(props.judgments)
    await applyRanks(input())
    state.value = 'done'
  } catch {
    state.value = 'error'
  }
})
</script>

<style scoped>
.rec { margin-bottom: 16px; }
.rec__form { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr) auto; gap: 14px; align-items: end; padding: 0 24px 16px; }
.rec__unit { align-self: center; font-size: 14px; color: var(--sub); }
.rec__msg { margin: 0; padding: 0 24px 20px; font-size: 14px; line-height: 1.6; color: var(--sub); }
.rec__list { margin: 0; padding: 0 12px 12px; list-style: none; }
.rec__item { display: grid; grid-template-columns: 32px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 12px; border-radius: 12px; color: inherit; text-decoration: none; }
.rec__item:hover { background: var(--n-25); }
.rec__no { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 50%; background: var(--brand); color: #fff; font-weight: 700; }
.rec__tags { margin-bottom: 4px; }
.rec__title { font-weight: 700; color: var(--ink); line-height: 1.45; }
.rec__why { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
@media (max-width: 720px) {
  .rec__form { grid-template-columns: minmax(0, 1fr); padding: 0 20px 16px; }
  .rec__form .btn { justify-self: start; }
  .rec__msg { padding: 0 20px 18px; }
}
</style>
