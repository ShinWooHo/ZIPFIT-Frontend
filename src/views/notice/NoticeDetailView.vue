<template>
  <div class="page">
    <div class="container">
      <RouterLink class="back" to="/notices"><AppIcon name="arrow-left" />공고 목록</RouterLink>

      <!-- 불러오는 중 / 없는 공고·오류 / 상세 -->
      <p v-if="!loaded" class="mute">공고를 불러오는 중이에요...</p>
      <div v-else-if="loadError" class="card">
        <div class="empty">
          <AppIcon name="search" />
          <b>{{ loadError }}</b>주소가 바뀌었거나 내려간 공고일 수 있어요.<br>
          <RouterLink class="btn btn--secondary btn--sm" to="/notices">공고 목록으로</RouterLink>
        </div>
      </div>
      <template v-else>
        <!-- 머리말: 태그·제목·기관, 공고 원문 링크, 핵심 정보 4칸 -->
        <section class="card dh">
          <div class="dh__top">
            <div>
              <div class="dh__tags">
                <NoticeTags :notice="n" />
                <span class="tag tag--line">{{ n.status || '접수 상태 미정' }}</span>
                <DdayBadge v-if="n.applyEndDate" :end="n.applyEndDate" />
              </div>
              <h1 class="dh__title">{{ n.title }}</h1>
              <!-- 공고번호는 있을 때만 (SH 공고는 API가 없어서 공고번호가 없어요) -->
            </div>
            <div class="dh__act">
              <!-- 원본 공고문 파일(PDF)은 관리자 검수용이라 주지 않아요. 기관의 공고 페이지 링크만 줘요 (기획안 7장 '공고문 출처 링크') -->
              <a v-if="n.detailUrl" class="btn btn--secondary btn--sm" :href="n.detailUrl" target="_blank" rel="noopener noreferrer"><AppIcon name="external" />공고 원문 보기</a>
            </div>
          </div>
          <dl class="dh__meta">
            <div><AppIcon name="calendar" /><div><dt>신청 기간</dt><dd class="num">{{ n.applyStartDate && n.applyEndDate ? period(n.applyStartDate, n.applyEndDate) : '미정' }}</dd></div></div>
            <div><AppIcon name="building" /><div><dt>공급 호수</dt><dd class="num">{{ n.supplyCount == null ? '공고 원문 참고' : n.supplyCount.toLocaleString('ko-KR') + '호' }}</dd></div></div>
            <div><AppIcon name="send" /><div><dt>신청 방법</dt><dd>{{ n.applyMethod || '공고 원문 참고' }}</dd></div></div>
            <div><AppIcon name="pin" /><div><dt>공급 위치</dt><dd>{{ placeText }}</dd></div></div>
          </dl>
        </section>

        <div class="cols">
          <div class="stack">
            <!-- 추가 질문 (13번): 이 공고에만 묻는 질문. 답은 저장하지 않고 판정(16번)에만 써요 -->
            <section v-if="hasProfile && (questions.length || questionError)" class="card">
              <div class="card__head">
                <div>
                  <h2 class="card__title">추가 질문</h2>
                  <p class="card__desc">이 공고에만 필요한 정보예요. 답할수록 판정이 정확해져요. 답은 저장하지 않아요.</p>
                </div>
              </div>
              <p v-if="questionError" class="qerr field__msg is-error">{{ questionError }}</p>
              <form v-else class="qform" @submit.prevent="judge()">
                <div v-for="q in questions" :key="q.inputCode" class="field">
                  <span class="field__label">{{ q.label }}<span class="opt">선택</span></span>
                  <p class="field__hint">{{ q.question }}</p>
                  <!-- 입력 형식(inputType)마다 칸 모양이 달라요 -->
                  <div v-if="q.inputType === 'MULTI'" class="chips">
                    <label v-for="o in q.choiceOptions" :key="o.value" class="chip">
                      <input v-model="answers[q.inputCode]" type="checkbox" :value="o.value"><span>{{ o.label }}</span>
                    </label>
                  </div>
                  <select v-else-if="q.inputType === 'SELECT'" v-model="answers[q.inputCode]" class="select" :aria-label="q.label">
                    <option value="">선택 안 함</option>
                    <option v-for="o in q.choiceOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
                  </select>
                  <input v-else-if="q.inputType === 'DATE'" v-model="answers[q.inputCode]" class="input" type="date" :aria-label="q.label">
                  <!-- 거주 지역은 글자로 받아요 (시·도 → 시·군·구 → 읍·면·동, 100자까지) -->
                  <input v-else-if="q.inputType === 'REGION'" v-model="answers[q.inputCode]" class="input" type="text" maxlength="100"
                         placeholder="예: 부산광역시 수영구 광안동" :aria-label="q.label">
                  <div v-else class="input-row">
                    <input v-model.number="answers[q.inputCode]" class="input" type="number" min="0" step="any" :aria-label="q.label">
                    <span v-if="q.unit" class="qunit">{{ q.unit }}</span>
                  </div>
                </div>
                <button class="btn btn--primary" type="submit" :disabled="judging">{{ judging ? '판정하는 중...' : '이 답으로 다시 판정하기' }}</button>
              </form>
            </section>

            <!-- 신청 조건 (16번 conditions): 조건마다 기준 · 내 결과 · 공고문 원문 문장과 쪽수 -->
            <section class="card">
              <div class="card__head">
                <div>
                  <h2 class="card__title">신청 조건</h2>
                  <p class="card__desc">공고문에서 뽑은 조건과 내 정보를 비교한 결과예요. 근거가 된 원문 문장과 쪽수를 같이 보여 드려요.</p>
                </div>
              </div>
              <ul v-if="result?.conditions?.length" class="conds">
                <li v-for="(c, i) in result.conditions" :key="i" class="cond">
                  <div class="cond__top">
                    <b class="cond__label">{{ c.label }}</b>
                    <span class="badge" :class="CONDITION_STATUS[c.status]?.badge">{{ CONDITION_STATUS[c.status]?.label ?? c.status }}</span>
                  </div>
                  <p v-if="c.criterion" class="cond__crit">기준: {{ c.criterion }}</p>
                  <blockquote v-if="c.quote" class="cond__quote">
                    “{{ c.quote }}”
                    <span v-if="c.quotePage" class="cond__page">공고문 {{ c.quotePage }}쪽</span>
                  </blockquote>
                </li>
              </ul>
              <div v-else class="empty">
                <AppIcon name="clock" />
                <b>{{ conditionsEmptyText }}</b>
              </div>
            </section>

            <!-- 일정 -->
            <section class="card">
              <div class="card__head"><h2 class="card__title">일정</h2></div>
              <dl class="sched">
                <div><dt>모집공고일</dt><dd class="num">{{ fullDate(n.noticeDate) }}</dd></div>
                <div><dt>신청 기간</dt><dd class="num">{{ n.applyStartDate && n.applyEndDate ? period(n.applyStartDate, n.applyEndDate) : '미정' }}</dd></div>
              </dl>
            </section>

            <!-- 공급 정보: 주택형별 호수와 위치 -->
            <section v-if="n.supplyUnits?.length" class="card">
              <div class="card__head">
                <div>
                  <h2 class="card__title">공급 정보</h2>
                  <p class="card__desc">주택형별 공급 호수와 위치예요. 임대료는 공고 원문에서 확인해 주세요.</p>
                </div>
              </div>
              <table class="utable">
                <thead><tr><th>주택형</th><th>공급 호수</th><th>위치</th></tr></thead>
                <tbody>
                  <tr v-for="(u, i) in n.supplyUnits" :key="i">
                    <td>{{ u.houseType }}</td>
                    <td class="num">{{ u.count == null ? '—' : u.count.toLocaleString('ko-KR') + '호' }}</td>
                    <td>{{ u.place }}</td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>

          <aside class="cols__side">
            <!-- 내 판정 (16번 결과 + 17번 AI 설명) -->
            <section class="card">
              <div class="card__head"><h2 class="card__title">내 판정</h2></div>
              <div v-if="!hasProfile" class="vc__lock">
                <AppIcon name="list-check" />
                <b>추가 정보가 필요해요</b>
                <p>소득·자산 같은 8가지를 넣으면 판정해 드려요.</p>
                <RouterLink class="btn btn--primary btn--sm" to="/my?go=me-profile">my에서 입력하기</RouterLink>
              </div>
              <div v-else-if="judgeError" class="vc__lock">
                <AppIcon name="alert" />
                <b>판정을 불러오지 못했어요</b>
                <p>{{ judgeError }}</p>
                <button class="btn btn--secondary btn--sm" type="button" @click="judge()">다시 시도</button>
              </div>
              <div v-else-if="!result" class="vc__lock">
                <AppIcon name="clock" />
                <b>판정하고 있어요...</b>
              </div>
              <div v-else class="vc__res">
                <span class="badge" :class="verdict.badge">{{ verdict.label }}</span>
                <p class="vc__reason">{{ reasonText }}</p>
                <button class="btn btn--soft btn--sm" type="button" :disabled="explaining || judging" @click="explain">
                  <AppIcon name="bot" />{{ explaining ? 'AI가 설명을 쓰는 중...' : 'AI 설명 보기' }}
                </button>
                <p v-if="explainError" class="field__msg is-error">{{ explainError }}</p>
                <p v-if="explanation" class="vc__ai">{{ explanation }}</p>
              </div>
              <div class="vc__foot">
                <a v-if="n.detailUrl" class="btn btn--primary btn--block" :href="n.detailUrl" target="_blank" rel="noopener noreferrer">신청 사이트 열기<AppIcon name="external" /></a>
                <p class="vc__note">{{ n.applyStartDate && !started ? `${monthDay(n.applyStartDate)}부터 신청할 수 있어요. ` : '' }}판정 결과는 참고용이에요. 최종 자격은 공고문과 기관 심사로 정해져요.</p>
              </div>
            </section>

            <!-- 챗봇: 누르면 이 공고의 '공고 질문' 탭으로 열려요 -->
            <div class="card tip">
              <span class="tip__ic"><AppIcon name="bot" /></span>
              <div>
                <b>조건이 헷갈리나요?</b>
                <p>이 공고문을 근거로 챗봇이 답해 드려요.</p>
                <RouterLink class="btn btn--soft btn--sm" :to="`/chatbot?notice=${n.noticeId}`">챗봇에게 묻기</RouterLink>
              </div>
            </div>
          </aside>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '../../components/common/AppIcon.vue'
import DdayBadge from '../../components/notice/DdayBadge.vue'
import NoticeTags from '../../components/notice/NoticeTags.vue'
import { getExtraQuestions, getNotice } from '../../api/notice'
import { getProfile } from '../../api/profile'
import { explainJudgment, judgeNotice } from '../../api/judgment'
import { CONDITION_STATUS, JUDGMENT_STATUS, REVIEW_REASON_TEXT } from '../../constants/judgment'
import { daysLeft, monthDay, period } from '../../utils/format'

const route = useRoute()

const n = ref(null)
const loaded = ref(false)     // 공고와 추가 정보를 다 확인했는지
const loadError = ref('')
const hasProfile = ref(false) // 추가 정보를 저장했는지 (실제 API로 확인)

// ── 내 판정: 13 추가 질문 → 16 최종 판정 → 17 AI 설명 ──
const questions = ref([])     // 13번: 이 공고에만 묻는 추가 질문
const questionError = ref('')
const answers = reactive({})  // 추가 질문의 답 { inputCode: 값 } (저장하지 않고 판정에만 써요)
const result = ref(null)      // 16번 응답 data { status, reviewReason, conditions }
const judging = ref(false)
const judgeError = ref('')
const explanation = ref('')   // 17번 AI 설명 문장
const explaining = ref(false)
const explainError = ref('')
let judgedAnswers = {}        // 지금 보이는 판정에 쓴 답 (AI 설명도 같은 답으로 요청해요)
let seq = 0                   // 다른 공고로 넘어가면 이전 공고의 늦은 응답은 버리려고 세는 번호

// 접수가 시작됐는지 (시작일이 오늘이거나 지났으면)
const started = computed(() => n.value.applyStartDate && daysLeft(n.value.applyStartDate) <= 0)

// 공급 위치: 첫 위치 + '외 N곳' (같은 위치는 한 번만 세요)
const placeText = computed(() => {
  const places = [...new Set((n.value.supplyUnits ?? []).map((u) => u.place).filter(Boolean))]
  if (!places.length) return n.value.region || '공고 원문 참고'
  return places.length > 1 ? `${places[0]} 외 ${places.length - 1}곳` : places[0]
})

// 공고 단위 결과 배지 (신청 가능 / 확인 필요 / 신청 불가)
const verdict = computed(() => JUDGMENT_STATUS[result.value?.status] ?? JUDGMENT_STATUS.NEEDS_REVIEW)

// '내 판정' 카드의 안내 문장
const reasonText = computed(() => {
  const r = result.value
  if (r.status === 'ELIGIBLE') return '공고문 조건을 모두 충족해요.'
  if (r.status === 'INELIGIBLE') return '충족하지 못한 조건이 있어요. 신청 조건에서 불충족 줄을 확인해 주세요.'
  return REVIEW_REASON_TEXT[r.reviewReason] ?? '확인이 더 필요해요. 신청 조건을 확인해 주세요.'
})

// 신청 조건 줄이 없을 때 안내
const conditionsEmptyText = computed(() => {
  if (!hasProfile.value) return '추가 정보를 넣으면 조건별 결과를 보여 드려요.'
  if (!result.value && !judgeError.value) return '조건을 비교하고 있어요...'
  return '정리된 조건이 아직 없어요. 공고 원문을 확인해 주세요.'
})

// 'YYYY-MM-DD' → 'YYYY.MM.DD'
const fullDate = (s) => s?.replaceAll('-', '.') || '미정'

// 답한 질문만 골라요. 빈 칸('')이나 빈 선택([])을 보내면 서버가 400으로 거절해요
function filledAnswers() {
  return Object.fromEntries(Object.entries(answers)
    .map(([code, value]) => [code, typeof value === 'string' ? value.trim() : value])
    .filter(([, value]) => value !== '' && value != null && !(Array.isArray(value) && value.length === 0)))
}

// 공고에 들어오면: 추가 질문(13)을 받고, 답 없이({}) 한 번 판정(16)해요
async function startJudgment(id) {
  const my = ++seq
  questions.value = []
  questionError.value = ''
  result.value = null
  judgeError.value = ''
  Object.keys(answers).forEach((code) => delete answers[code])
  try {
    const list = await getExtraQuestions(id)
    if (my !== seq) return
    questions.value = list
    list.forEach((q) => { answers[q.inputCode] = q.inputType === 'MULTI' ? [] : '' })
  } catch (error) {
    if (my === seq) questionError.value = error.message || '추가 질문을 불러오지 못했어요.'
  }
  if (my === seq) await judge()
}

// 최종 판정 (16): 지금 칸에 적힌 답으로 다시 판정해요
async function judge() {
  const my = seq
  judging.value = true
  judgeError.value = ''
  explanation.value = ''
  explainError.value = ''
  const sent = filledAnswers()
  try {
    const { data } = await judgeNotice(route.params.id, sent)
    if (my !== seq) return
    result.value = data
    judgedAnswers = sent
  } catch (error) {
    if (my === seq) judgeError.value = error.message || '판정을 불러오지 못했어요.'
  } finally {
    if (my === seq) judging.value = false
  }
}

// AI 설명 (17): 화면에 보이는 판정과 같은 답으로 요청해요
async function explain() {
  const my = seq
  explaining.value = true
  explainError.value = ''
  try {
    const { data } = await explainJudgment(route.params.id, judgedAnswers)
    if (my === seq) explanation.value = data.explanation
  } catch (error) {
    if (my !== seq) return
    explainError.value = error.code === 'JUDGMENT_EXPLANATION_UNAVAILABLE'
      ? 'AI 설명을 지금 만들 수 없어요. 잠시 후 다시 시도해 주세요.'
      : error.message || 'AI 설명을 불러오지 못했어요.'
  } finally {
    if (my === seq) explaining.value = false
  }
}

watch(() => route.params.id, async (id, _, onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  loaded.value = false
  loadError.value = ''
  try {
    const [{ data }, profile] = await Promise.all([getNotice(id), getProfile().catch(() => null)])
    if (!current) return
    const supplyUnits = (data.supplies ?? []).map((unit) => ({
      houseType: unit.houseType,
      count: unit.supplyCount,
      place: unit.location,
    }))
    n.value = {
      ...data,
      noticeDate: data.postDate?.slice(0, 10),
      applyStartDate: data.applyStartDate?.slice(0, 10),
      applyEndDate: data.applyEndDate?.slice(0, 10),
      supplyUnits,
      supplyCount: supplyUnits.length && supplyUnits.every((unit) => unit.count != null)
        ? supplyUnits.reduce((total, unit) => total + unit.count, 0) : null,
    }
    hasProfile.value = !!profile?.data
    if (hasProfile.value) startJudgment(id) // 기다리지 않아요: 공고 내용은 먼저 보여 주고 판정은 뒤따라 채워요
  } catch (error) {
    if (current) loadError.value = error.message || '공고를 불러오지 못했어요.'
  } finally {
    if (current) loaded.value = true
  }
}, { immediate: true })
</script>

<style scoped>
/* 추가 질문 */
.qform { display: flex; flex-direction: column; gap: 18px; padding: 16px 24px 22px; }
.qform .field__hint { margin: 0; }
.qform .btn { align-self: flex-start; }
.qerr { margin: 0; padding: 16px 24px 20px; }
.qunit { align-self: center; font-size: 14px; color: var(--sub); }

/* 신청 조건 */
.conds { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 16px 24px 20px; list-style: none; }
.cond { padding: 14px 16px; border: 1px solid var(--line); border-radius: 12px; }
.cond__top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.cond__label { font-size: 15px; color: var(--ink); }
.cond__crit { margin: 6px 0 0; font-size: 14px; color: var(--sub); }
.cond__quote { margin: 10px 0 0; padding: 8px 12px; border-left: 3px solid var(--line-strong); background: var(--n-25); font-size: 13.5px; line-height: 1.6; color: var(--sub); }
.cond__page { display: block; margin-top: 4px; font-size: 12.5px; color: var(--mute); }

/* 내 판정 결과 */
.vc__res { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; margin: 16px 24px 0; }
.vc__reason { margin: 0; font-size: 14px; line-height: 1.6; color: var(--sub); }
.vc__ai { margin: 0; padding: 12px 14px; border-radius: 12px; background: var(--n-25); font-size: 13.5px; line-height: 1.65; color: var(--ink); white-space: pre-line; }
</style>