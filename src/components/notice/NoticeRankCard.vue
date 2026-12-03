<template>
  <!-- 선정 순위: 순위를 확인한 공고에서만 보여요 (아직 확인하지 않은 공고는 카드를 숨겨요) -->
  <section v-if="rank && rank.selection !== 'NOT_EXTRACTED'" class="card">
    <div class="card__head">
      <div>
        <h2 class="card__title">선정 순위</h2>
        <p class="card__desc">신청한 사람 중 누구를 먼저 뽑는지 정한 기준이에요. 순위가 당첨 가능성을 뜻하지는 않아요.</p>
      </div>
    </div>

    <!-- 순위 없이 뽑는 공고(선착순 등)는 안내 문장만 -->
    <div v-if="rank.selection !== 'RANKED'" class="rk__plain">
      <p>{{ rank.selectionText }}</p>
      <blockquote v-if="rank.selectionQuote" class="rk__quote">
        “{{ rank.selectionQuote }}”
        <span v-if="rank.selectionQuotePage" class="rk__page">공고문 {{ rank.selectionQuotePage }}쪽</span>
      </blockquote>
    </div>

    <template v-else>
      <!-- 다른 순위(입주자격완화 순위 등)가 먼저 적용되는 공고는 그 안내를 먼저 보여요 -->
      <div v-if="rank.selectionQuote" class="rk__plain rk__prior">
        <p>{{ rank.selectionText }}</p>
        <blockquote class="rk__quote">“{{ rank.selectionQuote }}”</blockquote>
      </div>

      <!-- 계층(대학생, 청년 등)마다 순위 기준이 다른 공고는 볼 계층을 골라요 -->
      <div v-if="segments.length > 1" class="rk__segments" role="group" aria-label="계층 고르기">
        <button v-for="name in segments" :key="name" type="button" class="rk__seg"
                :class="{ 'is-on': name === segment }" :aria-pressed="name === segment" @click="segment = name">{{ name }}</button>
      </div>

      <!-- 신분이나 가구 사정으로만 순위가 갈리는 공고는 계산할 값이 없어서 기준만 보여요 -->
      <p v-if="!needsResidence && !needsCount" class="rk__plain">이 공고의 순위는 가구 유형이나 자격으로 정해져요. 아래 기준에서 내가 해당하는 순위를 확인해 주세요.</p>

      <!-- 내 순위 계산에 쓰는 값. 저장하지 않고 이 화면에서만 써요 -->
      <form v-else class="rk__form" @submit.prevent="load()">
        <label v-if="needsResidence" class="field">
          <span class="field__label">주민등록상 거주지<span class="opt">선택</span></span>
          <input v-model="residence" class="input" type="text" maxlength="100" placeholder="예: 경기도 이천시 갈산동">
        </label>
        <label v-if="needsCount" class="field">
          <span class="field__label">청약통장 납입 횟수<span class="opt">선택</span></span>
          <div class="input-row">
            <input v-model.number="subscriptionCount" class="input" type="number" min="0" max="1000" step="1">
            <span class="rk__unit">회</span>
          </div>
        </label>
        <button class="btn btn--primary" type="submit" :disabled="loading">{{ loading ? '계산하는 중...' : '내 순위 보기' }}</button>
      </form>
      <p v-if="error" class="rk__plain field__msg is-error">{{ error }}</p>

      <!-- 단지 · 주택형별 내 순위 -->
      <!-- 입력이 잘못돼 다시 계산하지 못했으면 이전 입력의 순위가 남아 보이지 않게 표를 숨겨요 -->
      <table v-if="shownUnits.length && !error && (needsResidence || needsCount)" class="utable">
        <thead><tr><th>단지 · 주택형</th><th>공급 호수</th><th>내 순위</th></tr></thead>
        <tbody>
          <tr v-for="(u, i) in shownUnits" :key="i">
            <td>{{ [u.complexName, u.houseType].filter(Boolean).join(' · ') || u.segment || '공고 전체' }}</td>
            <td class="num">{{ u.supplyCount == null ? '—' : u.supplyCount.toLocaleString('ko-KR') + '호' }}</td>
            <td>
              <span class="badge" :class="unitView(u).badge">{{ unitView(u).label }}</span>
              <p v-if="unitView(u).note" class="rk__note">{{ unitView(u).note }}</p>
            </td>
          </tr>
        </tbody>
      </table>

      <!-- 공고문의 순위 기준: 단지 · 전용면적 범위마다 묶어서, 원문 문장과 쪽수를 같이 -->
      <div class="rk__groups">
        <section v-for="g in groups" :key="g.key">
          <h3 class="rk__title">{{ g.title }}</h3>
          <ul class="rk__list">
            <li v-for="(c, i) in g.items" :key="i">
              <b>{{ c.rankNo }}순위</b> {{ c.text }}
              <blockquote v-if="c.quote" class="rk__quote">
                “{{ c.quote }}”
                <span v-if="c.quotePage" class="rk__page">공고문 {{ c.quotePage }}쪽</span>
              </blockquote>
            </li>
          </ul>
        </section>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { getNoticeRanks } from '../../api/notice'

const props = defineProps({
  noticeId: { type: [String, Number], required: true },
})

const rank = ref(null)          // 응답 data { selection, selectionText, criteria, units }
const segment = ref(null)       // 지금 보고 있는 계층. 계층 구분이 없는 공고는 null
const residence = ref('')
const subscriptionCount = ref('')
const loading = ref(false)
const error = ref('')
let seq = 0                     // 다른 공고로 넘어가면 이전 공고의 늦은 응답은 버려요

const INPUT_NAMES = { RESIDENCE_REGION: '거주지', SUBSCRIPTION_PAYMENT_COUNT: '청약통장 납입 횟수' }

// 단지 · 주택형 한 줄의 배지와 안내
function unitView(u) {
  // 순위가 나와도 '직장·대학 소재지로는 더 높은 순위일 수 있다'는 안내가 붙을 수 있어요
  if (u.status === 'RANKED') return { label: `${u.rankNo}순위`, badge: u.rankNo === 1 ? 'badge--ok' : 'badge--neutral', note: u.reason }
  if (u.status === 'NEEDS_INPUT') {
    const names = (u.missingInputs ?? []).map((code) => INPUT_NAMES[code] ?? code).join(', ')
    return { label: '입력 필요', badge: 'badge--chk', note: `${names}를 입력하면 알 수 있어요.` }
  }
  if (u.status === 'NEEDS_REVIEW') return { label: '확인 필요', badge: 'badge--chk', note: u.reason }
  if (u.status === 'NOT_RANKED') return { label: '해당 순위 없음', badge: 'badge--neutral', note: u.reason }
  return { label: '기준 없음', badge: 'badge--neutral', note: u.reason }
}

// '전용 50㎡ 미만'처럼 면적 범위를 글자로
function areaText(c) {
  if (c.areaFrom != null && c.areaBelow != null) return `전용 ${c.areaFrom}㎡ 이상 ${c.areaBelow}㎡ 미만`
  if (c.areaBelow != null) return `전용 ${c.areaBelow}㎡ 미만`
  if (c.areaFrom != null) return `전용 ${c.areaFrom}㎡ 이상`
  return ''
}

// 이 공고의 계층 이름(공고문에 적힌 순서). 계층 구분이 없으면 빈 목록
const segments = computed(() => [...new Set((rank.value?.criteria ?? []).map((c) => c.segment).filter(Boolean))])
// 고른 계층의 줄만. 계층이 없는 줄(모든 신청자 공통)은 항상 보여요
const inSegment = (row) => !row.segment || row.segment === segment.value
const shownCriteria = computed(() => (rank.value?.criteria ?? []).filter(inSegment))
const shownUnits = computed(() => (rank.value?.units ?? []).filter(inSegment))
// 입력 칸은 그 값으로 가릴 수 있는 기준이 있을 때만 보여요
const needsResidence = computed(() => shownCriteria.value.some((c) => c.kind === 'RESIDENCE' || c.kind === 'PLACE'))
const needsCount = computed(() => shownCriteria.value.some((c) => c.kind === 'SUBSCRIPTION'))

// 순위 기준을 단지 · 면적 범위마다 묶어요.
// 모든 단지에 공통인 줄(단지명 없음)은 같은 면적 범위의 단지 묶음마다 넣어요. 따로 떼어 두면 단지 묶음에 1·2순위만 보여서요
const groups = computed(() => {
  const all = shownCriteria.value
  const areaKey = (c) => `${c.areaFrom ?? ''}|${c.areaBelow ?? ''}`
  const byKey = new Map()
  const put = (key, title, area, c) => {
    if (!byKey.has(key)) byKey.set(key, { key, title, area, items: [] })
    byKey.get(key).items.push(c)
  }
  for (const c of all.filter((c) => c.complexName)) {
    put(`${c.complexName}|${areaKey(c)}`, [c.complexName, areaText(c)].filter(Boolean).join(' · '), areaKey(c), c)
  }
  const named = [...byKey.values()]
  const common = all.filter((c) => !c.complexName)
  const noArea = (c) => c.areaFrom == null && c.areaBelow == null
  // 면적 범위가 있는 공통 줄: 같은 면적의 단지 묶음에 넣고, 그런 묶음이 없으면 '모든 단지' 묶음으로
  for (const c of common.filter((c) => !noArea(c))) {
    const targets = named.filter((g) => g.area === areaKey(c))
    if (targets.length) targets.forEach((g) => g.items.push(c))
    else put(`|${areaKey(c)}`, [named.length ? '모든 단지' : '', areaText(c)].filter(Boolean).join(' · '), areaKey(c), c)
  }
  // 면적 범위도 없는 공통 줄(예: 3순위 그 밖)은 지금까지 만든 묶음 전부에 넣어요
  for (const c of common.filter(noArea)) {
    const targets = [...byKey.values()].filter((g) => g.key !== '||')
    if (targets.length) targets.forEach((g) => g.items.push(c))
    else put('||', '순위 기준', '|', c)
  }
  const list = [...byKey.values()]
  list.forEach((g) => g.items.sort((a, b) => a.rankNo - b.rankNo))
  return list
})

// 지금 칸에 적힌 값으로 순위를 다시 받아요. 빈 칸은 보내지 않아요
async function load() {
  const my = ++seq
  loading.value = true
  error.value = ''
  const body = {}
  if (residence.value.trim()) body.residence = residence.value.trim()
  if (subscriptionCount.value !== '' && subscriptionCount.value != null) body.subscriptionCount = subscriptionCount.value
  try {
    const { data } = await getNoticeRanks(props.noticeId, body)
    if (my === seq) rank.value = data
  } catch (e) {
    if (my !== seq) return
    if (rank.value) error.value = e.message || '순위를 불러오지 못했어요.' // 처음부터 실패하면 카드를 숨겨요
  } finally {
    if (my === seq) loading.value = false
  }
}

// 계층 목록이 바뀌면(다른 공고 등) 첫 계층을 골라요
watch(segments, (names) => {
  if (!names.includes(segment.value)) segment.value = names[0] ?? null
})

// 계층을 바꾸면 앞 계층에서 난 입력 오류 문구는 지워요 (입력란이 없는 계층에서는 다시 낼 방법이 없어요)
watch(segment, () => { error.value = '' })

watch(() => props.noticeId, () => {
  rank.value = null
  residence.value = ''
  subscriptionCount.value = ''
  load()
}, { immediate: true })
</script>

<style scoped>
.rk__plain { margin: 0; padding: 16px 24px 22px; font-size: 14.5px; line-height: 1.6; color: var(--sub); }
.rk__plain p { margin: 0; }
.rk__prior { padding-bottom: 4px; color: var(--ink); }
.rk__form { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr) auto; gap: 14px; align-items: end; padding: 16px 24px 20px; }
.rk__segments { display: flex; flex-wrap: wrap; gap: 8px; padding: 16px 24px 0; }
.rk__seg { padding: 7px 14px; border: 1px solid var(--line-strong); border-radius: 999px; background: transparent; font: inherit; font-size: 13.5px; color: var(--sub); cursor: pointer; }
.rk__seg.is-on { border-color: var(--brand); background: var(--brand); color: #fff; font-weight: 600; }
.rk__seg:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
.rk__unit { align-self: center; font-size: 14px; color: var(--sub); }
.rk__note { margin: 6px 0 0; font-size: 12.5px; line-height: 1.5; color: var(--mute); }
.rk__groups { display: flex; flex-direction: column; gap: 18px; padding: 18px 24px 22px; border-top: 1px solid var(--line-2); }
.rk__title { margin: 0 0 8px; font-size: 14.5px; color: var(--ink); }
.rk__list { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; font-size: 14px; line-height: 1.6; color: var(--sub); }
.rk__list b { margin-right: 6px; color: var(--ink); }
.rk__quote { margin: 6px 0 0; padding: 8px 12px; border-left: 3px solid var(--line-strong); background: var(--n-25); font-size: 13.5px; }
.rk__page { display: block; margin-top: 4px; font-size: 12.5px; color: var(--mute); }
@media (max-width: 720px) {
  .rk__form { grid-template-columns: minmax(0, 1fr); padding: 16px 20px 18px; }
  .rk__form .btn { justify-self: start; }
  .rk__plain, .rk__groups, .rk__segments { padding-left: 20px; padding-right: 20px; }
}
</style>
