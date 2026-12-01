<template>
  <div>
    <div class="page-head">
      <div>
        <h1 class="page-title">수정 이력</h1>
        <p class="page-desc">관리자가 조건을 고치거나 확인하고, 공고를 승인한 기록이에요. 누가 · 언제 · 무엇을 바꿨는지 남아요.</p>
      </div>
    </div>

    <div class="toolbar">
      <div class="search">
        <AppIcon name="search" />
        <label class="sr-only" for="log-q">공고명 · 조건으로 찾기</label>
        <input id="log-q" v-model="q" class="input" placeholder="공고명 · 조건으로 찾기" autocomplete="off">
      </div>
      <select v-model="who" class="select" aria-label="관리자">
        <option value="">관리자 전체</option>
        <option v-for="a in admins" :key="a">{{ a }}</option>
      </select>
      <div class="tabs" role="group" aria-label="기록 종류">
        <button v-for="t in KINDS" :key="t.key" type="button" class="tabs__b" :class="{ 'is-on': kind === t.key }"
                :aria-pressed="kind === t.key" @click="kind = t.key">{{ t.label }}</button>
      </div>
    </div>

    <section class="card card--clip">
      <!-- 휴대폰에서는 표가 '이름 | 내용' 카드로 바뀌어요 (data-l이 이름) -->
      <table class="atable atable--stack">
        <thead><tr><th>일시</th><th>공고</th><th>내용</th><th>관리자</th></tr></thead>
        <tbody>
          <tr v-if="loading"><td colspan="4"><p class="empty">불러오는 중이에요</p></td></tr>
          <tr v-else-if="error">
            <td colspan="4">
              <div class="empty">
                <AppIcon name="alert" /><b>불러오지 못했어요</b>{{ error }}
                <br><button type="button" class="btn btn--secondary btn--sm" @click="load">다시 시도</button>
              </div>
            </td>
          </tr>
          <tr v-else-if="!shown.length">
            <td colspan="4"><div class="empty"><AppIcon name="search" /><b>맞는 기록이 없어요</b>검색어나 고른 조건을 바꿔 보세요.</div></td>
          </tr>
          <template v-else>
            <tr v-for="(l, i) in shown" :key="i">
              <td data-l="일시" class="num nowrap"><div>{{ fmtAt(l.loggedAt) }}</div></td>
              <!-- 공고 상세로 가요. 검수 상세(24번)는 '검수 필요' 공고만 열려서, 이력에 남는 승인된 공고는 못 열어요 -->
              <td data-l="공고"><div><RouterLink class="link" :to="`/notices/${l.noticeId}`">{{ l.noticeTitle }}</RouterLink></div></td>
              <td data-l="내용">
                <div>
                  <span class="tag" :class="LOG_KIND[l.kind].cls">{{ LOG_KIND[l.kind].label }}</span>
                  <template v-if="l.kind === 'APPROVE'"> 공고를 승인했어요</template>
                  <template v-else-if="l.kind === 'EDIT'"> <b>{{ l.ruleLabel }}</b> <s>{{ l.before }}</s> → <b>{{ l.after }}</b></template>
                  <template v-else> <b>{{ l.ruleLabel }}</b> {{ l.after }} (그대로)</template>
                  <small v-if="l.memo" class="log__memo">{{ l.memo }}</small>
                </div>
              </td>
              <td data-l="관리자" class="nowrap"><div>{{ l.admin }}</div></td>
            </tr>
          </template>
        </tbody>
      </table>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import AppIcon from '../../components/common/AppIcon.vue'
import { getReviewLogs } from '../../api/admin'
import { LOG_KIND, fmtAt } from '../../constants/admin'

const KINDS = [
  { key: 'ALL', label: '전체' },
  { key: 'EDIT', label: '조건 수정 · 확인' },
  { key: 'APPROVE', label: '승인' },
]

const logs = ref([])
const loading = ref(true)
const error = ref('')
const q = ref('')        // 공고명 · 조건 검색어
const who = ref('')      // 관리자
const kind = ref('ALL')  // 기록 종류

async function load() {
  loading.value = true
  error.value = ''
  try {
    logs.value = (await getReviewLogs()).data
  } catch (e) {
    error.value = e.message || '잠시 후 다시 시도해 주세요.'
  } finally {
    loading.value = false
  }
}
onMounted(load)

// 관리자 선택지: 기록에 나온 이름들
const admins = computed(() => [...new Set(logs.value.map((l) => l.admin))])

// 종류 · 관리자 · 검색어로 걸러요 ('조건 수정 · 확인' 탭은 수정과 확인을 같이 보여 줘요)
const shown = computed(() => {
  const word = q.value.trim()
  return logs.value.filter((l) =>
    (kind.value === 'ALL' || (kind.value === 'APPROVE' ? l.kind === 'APPROVE' : l.kind !== 'APPROVE'))
    && (!who.value || l.admin === who.value)
    && (!word || l.noticeTitle.includes(word) || (l.ruleLabel || '').includes(word)))
})
</script>