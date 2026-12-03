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
                <div v-for="q in questions" :id="`q-${q.inputCode}`" :key="q.inputCode" class="field">
                  <span class="field__label">{{ q.label }}<span class="opt">선택</span></span>
                  <p class="field__hint">{{ q.question }}</p>
                  <!-- 모르는 값은 어디서 확인하는지 (13번 응답의 checkMethod · checkUrl, 서버 input_field에 적어 둔 값) -->
                  <details v-if="q.checkMethod" class="qhelp">
                    <summary><AppIcon name="help" />어디서 확인하나요?</summary>
                    <p>{{ q.checkMethod }}</p>
                    <a v-if="q.checkUrl" :href="q.checkUrl" target="_blank" rel="noopener">확인 사이트 열기<AppIcon name="external" /></a>
                  </details>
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
              <div v-if="result?.conditions?.length" class="cgroups">
                <!-- 공통 조건 + 대상 계층별 조건 (계층은 하나만 충족하면 돼요) -->
                <section v-for="g in conditionView.groups" :key="g.key" class="cgroup">
                  <p v-if="g.intro" class="cgroup__intro">대상 계층 — 아래 계층 중 <b>하나만</b> 충족하면 돼요.</p>
                  <div class="cgroup__head">
                    <h3 class="cgroup__title">{{ g.title }}</h3>
                    <span class="cgroup__count">{{ countText(g.items) }}</span>
                  </div>
                  <ul class="conds">
                    <li v-for="(c, i) in g.items" :key="i" class="cond">
                      <div class="cond__top">
                        <b class="cond__label">{{ c.label }}</b>
                        <span class="badge" :class="CONDITION_STATUS[c.status]?.badge">{{ CONDITION_STATUS[c.status]?.label ?? c.status }}</span>
                      </div>
                      <p v-if="c.criterion" class="cond__crit">기준: {{ criterionText(c.criterion) }}</p>
                      <blockquote v-if="c.quote" class="cond__quote">
                        “{{ c.quote }}”
                        <span v-if="c.quotePage" class="cond__page">공고문 {{ c.quotePage }}쪽</span>
                      </blockquote>
                      <!-- 확인 필요인 조건: 왜 비교 못 했는지 + 어디서 채우는지 (reviewHint) -->
                      <p v-if="reviewHint(c)" class="cond__fix">
                        {{ reviewHint(c).text }}
                        <RouterLink v-if="reviewHint(c).kind === 'profile'" :to="{ path: '/my', query: { go: 'me-profile', field: reviewHint(c).field } }">my에서 입력하기<AppIcon name="arrow-right" /></RouterLink>
                        <button v-else-if="reviewHint(c).kind === 'question'" type="button" @click="goQuestion(reviewHint(c).code)">추가 질문에 답하기<AppIcon name="arrow-right" /></button>
                      </p>
                    </li>
                  </ul>
                </section>

                <!-- 신청 제한 사유 · 참고 사항: 입력 없이 통과로 보고, 목록에는 그대로 보여 줘요 (기획안 261130 ②) -->
                <section v-if="conditionView.notes.length" class="cgroup">
                  <div class="cgroup__head"><h3 class="cgroup__title">신청 제한 사유 · 참고 사항</h3></div>
                  <p class="cgroup__desc">해당하는 사람만 신청이 막히는 사유와 안내예요. 판정에서는 통과로 보고 그대로 보여 드려요.</p>
                  <ul class="notes">
                    <li v-for="(c, i) in conditionView.notes" :key="i">
                      <b>{{ c.label }}</b> “{{ c.quote || c.criterion }}”
                      <span v-if="c.quotePage" class="cond__page">공고문 {{ c.quotePage }}쪽</span>
                    </li>
                  </ul>
                </section>

                <!-- 기타 조건: 비교할 입력이 없어서 자동으로 판단할 수 없어요 -->
                <section v-if="conditionView.toCheck.length" class="cgroup cgroup--check">
                  <div class="cgroup__head"><h3 class="cgroup__title">공고문에서 직접 확인해 주세요</h3></div>
                  <p class="cgroup__desc">자동으로 비교할 수 없는 조건이에요. 이 조건 때문에 결과가 '확인 필요'일 수 있어요.</p>
                  <ul class="notes">
                    <li v-for="(c, i) in conditionView.toCheck" :key="i">
                      “{{ c.quote || c.criterion }}”
                      <span v-if="c.quotePage" class="cond__page">공고문 {{ c.quotePage }}쪽</span>
                    </li>
                  </ul>
                </section>
              </div>
              <div v-else class="empty">
                <AppIcon name="clock" />
                <b>{{ conditionsEmptyText }}</b>
              </div>
            </section>

            <!-- 선정 순위: 공고문의 순위 기준과 단지 · 주택형별 내 순위 (순위를 확인한 공고만 보여요) -->
            <NoticeRankCard :notice-id="n.noticeId" />
            <NoticeApplyStatusCard :notice-id="n.noticeId" />

            <!-- 일정 -->
            <section class="card">
              <div class="card__head"><h2 class="card__title">일정</h2></div>
                <dl class="sched">
                <div><dt>모집공고일</dt><dd class="num">{{ fullDate(n.noticeDate) }}</dd></div>
                <div><dt>신청 기간</dt><dd class="num">{{ n.applyStartDate && n.applyEndDate ? period(n.applyStartDate, n.applyEndDate) : '미정' }}</dd></div>
                <!-- 인터넷 접수 마감 시각 (서버가 공고문에서 읽은 값). 못 읽은 공고는 값이 없어서 줄을 숨겨요. 현장 접수는 더 일찍 끝날 수 있어요 -->
                <div v-if="n.applyDeadline"><dt>인터넷 접수 마감</dt><dd class="num">{{ monthDayTime(n.applyDeadline) }}</dd></div>
                <!-- 공고 마감일 (LH 목록 API CLSG_DT): 신청 기간이 없는 상시모집 공고도 이 날짜는 있어요 -->
                <div><dt>공고 마감일</dt><dd class="num">{{ fullDate(n.closeDate) }}</dd></div>
              </dl>
            </section>

            <!-- 공급 정보: 주택형별 호수와 위치 -->
            <section v-if="n.supplyUnits?.length" class="card">
              <div class="card__head">
                <div>
                  <h2 class="card__title">공급 정보</h2>
                  <p class="card__desc">주택형별 공급 호수와 단지예요. 임대료는 공고 원문에서 확인해 주세요.</p>
                </div>
              </div>
              <table class="utable">
                <thead><tr><th>주택형</th><th>공급 호수</th><th>단지 · 위치</th></tr></thead>
                <tbody>
                    <tr v-for="(u, i) in n.supplyUnits" :key="i">
                    <td>{{ u.houseType }}</td>
                    <td class="num">{{ u.count == null ? '—' : u.count.toLocaleString('ko-KR') + '호' }}</td>
                    <!-- LH 공급정보 API가 소재지를 거의 안 줘서 단지명을 같이 보여 줘요 -->
                    <td>{{ [u.complex, u.place].filter(Boolean).join(' · ') || '—' }}</td>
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
import NoticeRankCard from '../../components/notice/NoticeRankCard.vue'
import NoticeApplyStatusCard from '../../components/notice/NoticeApplyStatusCard.vue'
import { getExtraQuestions, getNotice } from '../../api/notice'
import { getProfile } from '../../api/profile'
import { explainJudgment, judgeNotice } from '../../api/judgment'
import {
  CONDITION_STATUS, CRITERION_CODE_TEXT, JUDGMENT_STATUS, NOTE_CONDITION_LABELS, OTHER_CONDITION_LABEL, REVIEW_REASON_TEXT,
} from '../../constants/judgment'
import { daysLeft, monthDay, monthDayTime, period } from '../../utils/format'

// my의 '내 추가 정보'(기본 정보 8개)로 비교하는 조건 이름 → 그 항목 코드 (rule_field.label → input_code, is_basic = 1)
// 이 조건이 확인 필요면 대부분 내 정보가 '모름'이거나 비어 있는 경우라, my의 그 항목으로 바로 보내요
const PROFILE_CONDITION_FIELDS = new Map([
  ['만 나이 상한', 'BIRTH_DATE'], ['만 나이 하한', 'BIRTH_DATE'],
  ['학업·직업 상태', 'OCCUPATION_GROUPS'],
  ['본인 무주택 여부', 'HOMELESS_SELF'], ['가구원 무주택 여부', 'HOMELESS_HOUSEHOLD'],
  ['가구원 수 상한', 'HOUSEHOLD_SIZE'], ['가구원 수 하한', 'HOUSEHOLD_SIZE'],
  ['본인 월소득 상한', 'MONTHLY_INCOME'],
  ['본인 총자산 상한', 'TOTAL_ASSETS'], ['세대 총자산 상한', 'TOTAL_ASSETS'],
  ['본인 자동차 가액 상한', 'CAR_VALUE'], ['세대 자동차 가액 상한', 'CAR_VALUE'],
])
// 이 공고의 추가 질문(13번)으로 비교하는 조건 이름 → 그 질문 코드 (rule_field.label → input_code, is_basic = 0)
const QUESTION_CONDITION_FIELDS = new Map([
  ['미성년 자녀 수 하한', 'MINOR_CHILD_COUNT'], ['미성년 자녀 수 상한', 'MINOR_CHILD_COUNT'],
  ['막내 자녀 출생일(이 날짜 이후)', 'YOUNGEST_CHILD_BIRTH_DATE'],
  ['청약통장 납입 횟수 하한', 'SUBSCRIPTION_PAYMENT_COUNT'],
  ['거주 지역', 'RESIDENCE_REGION'],
])

// 확인 필요인 조건마다 '왜 비교 못 했는지'와 '어디서 채우는지'를 정해요
// kind: 'profile'(my의 그 항목으로) · 'question'(위 추가 질문으로) · 없음(안내 글만)
function reviewHint(c) {
  if (c.status !== 'NEEDS_REVIEW') return null
  // 판정 코드가 만든 줄 (BasicJudgment): 2인 이상 가구는 세대 소득이 기준인데 집핏은 본인 소득만 받아요
  if (c.label === '가구원 소득 합산') {
    return { text: '2인 이상 가구는 가구원 소득을 모두 더한 금액이 기준이에요. 집핏은 본인 소득만 받아서, 바로 위 기준 이하인지 직접 더해 확인해 주세요.' }
  }
  // 기준 값이 없으면 내 정보가 아니라 공고 조건 쪽 문제예요
  if (!c.criterion) return { text: '공고문에서 기준 값을 자동으로 읽지 못했어요. 위 원문 문장을 직접 확인해 주세요.' }
  const field = PROFILE_CONDITION_FIELDS.get(c.label)
  if (field) return { kind: 'profile', field, text: '내 정보가 ‘모름’이거나 비어 있어서 비교하지 못했어요.' }
  const code = QUESTION_CONDITION_FIELDS.get(c.label)
  if (code && questions.value.some((q) => q.inputCode === code)) {
    return { kind: 'question', code, text: '추가 질문에 답하지 않았거나, 그 답으로는 비교할 수 없었어요.' }
  }
  return { text: '자동으로 비교할 수 없는 조건이에요. 위 원문 문장을 직접 확인해 주세요.' }
}

// '추가 질문에 답하기'를 누르면: 위 추가 질문 칸으로 올라가 입력 칸에 커서를 두고 잠깐 강조해요
function goQuestion(code) {
  const el = document.getElementById(`q-${code}`)
  if (!el) return
  el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  el.querySelector('input, select')?.focus({ preventScroll: true })
  el.classList.add('field--focus')
  setTimeout(() => el.classList.remove('field--focus'), 2500)
}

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

// 신청 조건을 화면용으로 나눠요 (16번 conditions)
// groups: 공통 조건(segment 없음) 먼저, 그다음 대상 계층별 / notes: 신청 제한 사유 · 참고 사항 / toCheck: 기타 조건
const conditionView = computed(() => {
  const byKey = new Map()
  const notes = []
  const toCheck = []
  const seen = new Set() // notes · toCheck는 계층마다 같은 문장이 반복돼서 한 번만 보여 줘요
  const once = (list, c) => {
    const key = `${c.label}|${c.quote}|${c.criterion}`
    if (!seen.has(key)) { seen.add(key); list.push(c) }
  }
  for (const c of result.value?.conditions ?? []) {
    if (c.label === OTHER_CONDITION_LABEL) once(toCheck, c)
    else if (NOTE_CONDITION_LABELS.includes(c.label)) once(notes, c)
    else {
      const key = c.segment ?? ''
      if (!byKey.has(key)) byKey.set(key, [])
      byKey.get(key).push(c)
    }
  }
  const hasSegments = [...byKey.keys()].some((key) => key !== '')
  const groups = []
  if (byKey.has('')) groups.push({ key: '', title: hasSegments ? '공통 조건 (모두 충족해야 해요)' : '조건', items: byKey.get('') })
  let intro = true
  for (const [key, items] of byKey) {
    if (key === '') continue
    groups.push({ key, title: key, items, intro })
    intro = false
  }
  return { groups, notes, toCheck }
})

// 한 묶음의 결과 개수: '충족 3 · 확인 필요 1'
function countText(items) {
  return ['ELIGIBLE', 'NEEDS_REVIEW', 'INELIGIBLE']
    .map((status) => [CONDITION_STATUS[status].label, items.filter((c) => c.status === status).length])
    .filter(([, count]) => count > 0)
    .map(([label, count]) => `${label} ${count}`)
    .join(' · ')
}

// 기준 글자 안의 코드 값을 화면 글자로 바꿔요 (예: 'SINGLE' → '미혼'). 모르는 코드는 그대로 둬요
const criterionText = (text) => text.replace(/\b[A-Z][A-Z_]*[A-Z]\b/g, (code) => CRITERION_CODE_TEXT[code] ?? code)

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
      complex: unit.complexName, // 단지명 (예: 서울가좌역 행복주택)
    }))
    n.value = {
      ...data,
      noticeDate: data.postDate?.slice(0, 10),
      closeDate: data.closeDate?.slice(0, 10),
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

/* 추가 질문 '어디서 확인하나요?' (누르면 펼쳐짐) */
.qhelp { margin-top: -4px; font-size: 13.5px; color: var(--sub); }
.qhelp summary { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; color: var(--brand); cursor: pointer; list-style: none; }
.qhelp summary::-webkit-details-marker { display: none; }
.qhelp p { margin: 6px 0 0; padding: 10px 12px; border-radius: 10px; background: var(--n-25); line-height: 1.6; }
.qhelp a { display: inline-flex; align-items: center; gap: 4px; margin-top: 6px; font-weight: 700; color: var(--brand); }

/* 신청 조건 */
.cgroups { display: flex; flex-direction: column; gap: 22px; padding: 16px 24px 22px; }
.cgroup__intro { margin: 0 0 10px; padding: 10px 12px; border-radius: 10px; background: var(--n-25); font-size: 13.5px; color: var(--sub); }
.cgroup__head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
.cgroup__title { margin: 0; font-size: 15px; color: var(--ink); }
.cgroup__count { font-size: 12.5px; color: var(--mute); white-space: nowrap; }
.cgroup__desc { margin: -4px 0 10px; font-size: 13px; color: var(--mute); }
.cgroup--check { padding: 14px 16px; border: 1px dashed var(--line-strong); border-radius: 12px; }
.notes { display: flex; flex-direction: column; gap: 8px; margin: 0; padding-left: 18px; font-size: 13.5px; line-height: 1.6; color: var(--sub); }
.notes b { margin-right: 4px; color: var(--ink); }
.conds { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; }
.cond { padding: 14px 16px; border: 1px solid var(--line); border-radius: 12px; }
.cond__top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.cond__label { font-size: 15px; color: var(--ink); }
.cond__crit { margin: 6px 0 0; font-size: 14px; color: var(--sub); }
.cond__quote { margin: 10px 0 0; padding: 8px 12px; border-left: 3px solid var(--line-strong); background: var(--n-25); font-size: 13.5px; line-height: 1.6; color: var(--sub); }
.cond__page { display: block; margin-top: 4px; font-size: 12.5px; color: var(--mute); }
.cond__fix { margin: 10px 0 0; font-size: 13.5px; color: var(--chk); }
.cond__fix a, .cond__fix button { display: inline-flex; align-items: center; gap: 2px; margin-left: 4px; font-weight: 700; color: var(--brand); }
.cond__fix button { padding: 0; border: 0; background: none; font: inherit; font-weight: 700; cursor: pointer; }
/* 확인 필요 조건에서 넘어온 추가 질문 잠깐 강조 */
.qform .field { border-radius: 10px; transition: background-color .4s, box-shadow .4s; }
.qform .field--focus { background: var(--brand-50); box-shadow: 0 0 0 8px var(--brand-50); }

/* 내 판정 결과 */
.vc__res { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; margin: 16px 24px 0; }
.vc__reason { margin: 0; font-size: 14px; line-height: 1.6; color: var(--sub); }
.vc__ai { margin: 0; padding: 12px 14px; border-radius: 12px; background: var(--n-25); font-size: 13.5px; line-height: 1.65; color: var(--ink); white-space: pre-line; }
</style>