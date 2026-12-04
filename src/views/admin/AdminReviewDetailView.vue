<template>
  <div class="page">
    <div class="container">
      <RouterLink class="back" :to="backTo"><AppIcon name="arrow-left" />공고 검수</RouterLink>

      <p v-if="loading" class="empty">불러오는 중이에요</p>
      <section v-else-if="!notice" class="card">
        <div class="empty">
          <AppIcon name="search" /><b>공고를 찾을 수 없어요</b>{{ error || '지워졌거나 없는 공고 번호예요.' }}
          <br><RouterLink class="btn btn--secondary btn--sm" to="/admin/reviews">목록으로</RouterLink>
        </div>
      </section>

      <template v-else>
        <!-- 머리말: 태그 · 제목 · 버튼 + 핵심 정보 4칸 + 상태 안내 -->
        <section class="card dh">
          <div class="dh__top">
            <div>
              <div class="dh__tags">
                <span class="tag tag--brand">{{ notice.source }}</span>
                <span class="tag tag--type">{{ notice.supplyType || '유형 추출 전' }}</span>
                <span v-if="notice.originalNoticeId" class="tag tag--line">정정공고</span>
                <span class="badge" :class="REVIEW_STATUS[notice.extractStatus].badge">{{ REVIEW_STATUS[notice.extractStatus].label }}</span>
              </div>
              <h1 class="dh__title">{{ notice.title }}</h1>
              <p class="dh__org">
                {{ notice.source }}
                <template v-if="notice.noticeNo"> · 공고번호 <span class="num">{{ notice.noticeNo }}</span></template>
                <template v-else> · {{ notice.source === 'SH' ? 'SH 게시판에서 받은 공고' : '자동 수집한 공고' }}</template>
                <template v-if="notice.originalNoticeId">
                  · 원 공고 <RouterLink class="link" :to="`/admin/reviews/${notice.originalNoticeId}`">{{ notice.originalNoticeNo }}</RouterLink>
                </template>
              </p>
            </div>
            <div class="dh__act">
              <a v-if="notice.detailUrl" class="btn btn--secondary btn--sm" :href="notice.detailUrl" target="_blank" rel="noopener noreferrer">
                <AppIcon name="external" />{{ notice.source === 'SH' ? 'SH 인터넷청약' : 'LH청약플러스' }}에서 보기
              </a>
              <!-- 조건이 없으면(추출 실패) 승인 버튼이 꺼져요. 백엔드도 조건 없는 공고는 승인을 거절해요 -->
              <button v-if="isReview" type="button" class="btn btn--primary btn--sm" :disabled="!canApprove || busy" @click="approve">
                <AppIcon name="check" />승인하기
              </button>
            </div>
          </div>

          <dl class="dh__meta">
            <div><AppIcon name="calendar" /><div><dt>접수 기간</dt>
              <dd :class="{ num: notice.applyStartDate }">{{ notice.applyStartDate ? period(notice.applyStartDate, notice.applyEndDate) : '미정' }}</dd></div></div>
            <div><AppIcon name="pin" /><div><dt>지역</dt><dd>{{ notice.region || '공고 원문 참고' }}</dd></div></div>
            <!-- 게시일 (LH 목록 API 공고게시일). SH 관리자 등록 공고는 게시일이 없어요 -->
            <div><AppIcon name="clock" /><div><dt>게시일</dt>
              <dd :class="{ num: notice.collectedAt }">{{ notice.collectedAt ? notice.collectedAt.slice(0, 10).replaceAll('-', '.') : '없음' }}</dd></div></div>
            <!-- 공고문 PDF를 화면에 보여 주는 API는 아직 없어서, 원문은 위쪽 버튼으로 기관 사이트에서 봐요 -->
            <div><AppIcon name="file" /><div><dt>공고문</dt><dd>{{ hasPdf ? '오른쪽에서 보기' : '기관 사이트에서 보기' }}</dd></div></div>
          </dl>

          <!-- 상태 안내 4가지: 추출 실패 / 확인 필요 조건 남음 / 다 정리함 / 승인됨 -->
          <div v-if="isReview && !notice.rules.length" class="callout callout--warn dh__call">
            <AppIcon name="alert" />
            <div><b>{{ notice.reviewReason }}.</b> {{ notice.reviewDetail }}</div>
            <button type="button" class="btn btn--secondary btn--sm callout__act" :disabled="busy" @click="retry">
              <AppIcon name="refresh" />다시 추출
            </button>
          </div>
          <div v-else-if="isReview && warns" class="callout callout--warn dh__call">
            <AppIcon name="alert" />
            <div><b>{{ notice.reviewReason }}.</b> {{ notice.reviewDetail }} 자동 검증을 통과하지 못한 조건이 {{ warns }}개 있어요. 원문과 비교해 고친 뒤 승인해 주세요.</div>
          </div>
          <div v-else-if="isReview" class="callout dh__call">
            <AppIcon name="check" />
            <div><b>{{ notice.reviewReason }}.</b> {{ notice.reviewDetail }} 조건을 훑어보고 승인하면 사용자 판정에 쓰여요.</div>
          </div>
          <div v-else class="callout callout--plain dh__call">
            <AppIcon name="shield" />
            <div><b>승인된 공고예요.</b> {{ approvedText }} 조건을 고치면 사용자 판정에 바로 반영돼요.</div>
            <RouterLink v-if="next" class="btn btn--primary btn--sm callout__act" :to="`/admin/reviews/${next.noticeId}`">
              다음 공고 검수<AppIcon name="arrow-right" />
            </RouterLink>
          </div>
        </section>

        <div class="rv">
          <div class="stack">
            <!-- 정정공고면 원 공고의 조건과 나란히 -->
            <section v-if="original" class="card card--clip">
              <div class="card__head">
                <div>
                  <h2 class="card__title">원 공고와 비교</h2>
                  <p class="card__desc">정정공고예요. 원 공고(공고번호 {{ original.noticeNo }})에서 바뀐 조건을 확인해 주세요.</p>
                </div>
                <RouterLink class="btn btn--ghost btn--sm" :to="`/admin/reviews/${original.noticeId}`">원 공고 보기</RouterLink>
              </div>
              <table class="difft">
                <thead><tr><th>조건</th><th>원 공고</th><th>정정공고</th></tr></thead>
                <tbody>
                  <tr v-for="row in diffRows" :key="row.label">
                    <td>{{ row.label }}</td>
                    <td><s v-if="row.changed">{{ row.before }}</s><template v-else>{{ row.before }}</template></td>
                    <td><b v-if="row.changed">{{ row.after }}</b><template v-else>{{ row.after }} <span class="mute">(같음)</span></template></td>
                  </tr>
                </tbody>
              </table>
            </section>

            <!-- SH만: 승인하면 공고에 저장될 접수 일정 · 공급정보 초안 (AI가 공고문에서 뽑은 값) -->
            <section v-if="notice.source === 'SH' && notice.shDraft" class="card">
              <div class="card__head">
                <div>
                  <h2 class="card__title">접수 일정 · 공급정보 (초안)</h2>
                  <p class="card__desc">승인하면 이 내용이 공고의 접수 기간과 공급정보로 저장돼요. 원문과 맞는지 확인해 주세요</p>
                </div>
              </div>
              <ol class="rules">
                <li v-for="(s, i) in notice.shDraft.schedules" :key="'s' + i" class="rule">
                  <div class="rule__top">
                    <span class="cond__label"><span class="cond__n">{{ i + 1 }}</span>접수 기간</span>
                  </div>
                  <p class="rule__val num">{{ draftAt(s.start) }} ~ {{ draftAt(s.end) }}</p>
                  <blockquote v-if="s.quote" class="quote">
                    <p>“{{ s.quote }}”</p>
                    <cite><AppIcon name="file" /><template v-if="s.quotePage">공고문 {{ s.quotePage }}쪽</template><template v-else>쪽수 없음</template></cite>
                  </blockquote>
                  <div v-if="s.quotePage && hasPdf" class="rule__act">
                    <button type="button" class="btn btn--ghost btn--sm" @click="showDraftPage(s.quotePage)"><AppIcon name="eye" />{{ s.quotePage }}쪽 보기</button>
                  </div>
                </li>
                <li v-if="!notice.shDraft.schedules.length" class="rule is-warn">
                  <p class="rule__issue"><AppIcon name="alert" /><span>접수 기간을 찾지 못했어요. 승인해도 접수 기간은 비어 있어요</span></p>
                </li>
              </ol>
              <table v-if="notice.shDraft.supplies.length" class="difft">
                <thead><tr><th>단지 · 소재지</th><th>주택형</th><th>호수</th><th>근거</th></tr></thead>
                <tbody>
                  <tr v-for="(u, i) in notice.shDraft.supplies" :key="'u' + i">
                    <td>{{ u.complexName || '단지명 없음' }}<br><span class="mute">{{ u.location || '소재지 없음' }}</span></td>
                    <td>{{ u.houseType || '-' }}</td>
                    <td class="num">{{ u.supplyCount ?? '모름' }}</td>
                    <td>
                      <button v-if="u.quotePage && hasPdf" type="button" class="btn btn--ghost btn--sm" @click="showDraftPage(u.quotePage)">{{ u.quotePage }}쪽</button>
                      <template v-else>{{ u.quotePage ? u.quotePage + '쪽' : '-' }}</template>
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <!-- 추출한 조건 -->
            <section v-if="notice.rules.length" class="card">
              <div class="card__head">
                <div>
                  <h2 class="card__title">추출한 조건</h2>
                  <p class="card__desc">조건 {{ notice.rules.length }}개<template v-if="warns"> · 확인 필요 {{ warns }}개</template> · 따옴표 안은 공고문 원문이에요</p>
                </div>
              </div>
              <ol class="rules">
                <li v-for="(r, i) in notice.rules" :key="r.ruleId" class="rule"
                    :class="{ 'is-warn': r.check === 'WARN', 'is-active': focusId === r.ruleId }">
                  <div class="rule__top">
                    <span class="cond__label"><span class="cond__n">{{ i + 1 }}</span>{{ r.label }}<span class="tag tag--line">{{ r.segment }}</span></span>
                    <span class="res" :class="RULE_CHECK[r.check].cls"><AppIcon :name="RULE_CHECK[r.check].icon" />{{ RULE_CHECK[r.check].label }}</span>
                  </div>
                  <!-- 기준 없음 · 미확인은 글자 대신 태그 (미확인은 AI 결과로만 생겨요) -->
                  <p class="rule__val">
                    <template v-if="r.valueState === 'VALUE'">{{ r.criterion }}</template>
                    <span v-else class="tag" :class="r.valueState === 'NONE' ? 'tag--type' : 'tag--chk'">{{ VALUE_STATE[r.valueState] }}</span>
                  </p>
                  <blockquote v-if="r.quote" class="quote">
                    <p>“{{ r.quote }}”</p>
                    <cite><AppIcon name="file" /><template v-if="r.quotePage">공고문 {{ r.quotePage }}쪽</template><template v-else>쪽수 없음</template><b v-if="r.quoteMissing" class="quote__bad"> · 이 쪽에 없는 문장</b></cite>
                  </blockquote>
                  <p v-else class="rule__noq"><AppIcon name="file" />원문 근거 문장이 없어요<template v-if="r.quotePage"> · 공고문 {{ r.quotePage }}쪽</template></p>
                  <p v-if="r.check === 'WARN'" class="rule__issue"><AppIcon name="alert" /><span>{{ r.issue }}</span></p>
                  <div class="rule__act">
                      <button v-if="r.quotePage && hasPdf" type="button" class="btn btn--ghost btn--sm" @click="showPage(r)">
                      <AppIcon name="eye" />{{ r.quotePage }}쪽 보기
                    </button>
                    <!-- 검증 통과 줄에도 고치기를 둬요: 코드 검증은 값이 맞는지까지는 못 봐요 (11-26 결정) -->
                    <button type="button" class="btn btn--secondary btn--sm" @click="editing = r"><AppIcon name="pencil" />고치기</button>
                    <!-- '이대로 맞아요'는 뺐어요: 백엔드 API가 없어요. 맞으면 그대로 승인하면 돼요 -->
                  </div>
                </li>
              </ol>
            </section>
            <section v-else class="card">
              <div class="empty">
                <AppIcon name="alert" /><b>뽑은 조건이 없어요</b>추출에 실패해서 조건이 아직 없어요. 다시 추출하면 여기에 조건과 원문 문장이 나와요.
              </div>
            </section>

            <!-- 추출 기록 (Haiku → 검증 → Sonnet → 검증) -->
            <section v-if="notice.runs.length" class="card">
              <div class="card__head">
                <div><h2 class="card__title">추출 기록</h2><p class="card__desc">AI가 뽑고 코드가 검증한 순서예요</p></div>
              </div>
              <ul class="blist">
                <li v-for="(run, i) in notice.runs" :key="i">
                  <span class="bdot" :class="run.result === 'PASS' ? 'bdot--ok' : 'bdot--no'"><AppIcon :name="run.result === 'PASS' ? 'check' : 'x'" /></span>
                  <div class="blist__main">
                    <div class="blist__top"><b>{{ run.stage }} · {{ run.model }}</b><span class="num mute">{{ fmtAt(run.runAt) }}</span></div>
                    <p>{{ run.result === 'PASS' ? '검증 통과' : '검증 실패' }} · {{ run.message }}</p>
                    <p v-if="run.inputTokens != null" class="blist__tok num">토큰 입력 {{ run.inputTokens.toLocaleString('ko-KR') }} · 출력 {{ run.outputTokens.toLocaleString('ko-KR') }}</p>
                  </div>
                </li>
                <li v-if="notice.runs[notice.runs.length - 1].result === 'FAIL'">
                  <span class="bdot bdot--warn"><AppIcon name="alert" /></span>
                  <div class="blist__main">
                    <div class="blist__top"><b>확인 필요로 넘김</b></div>
                    <p>관리자가 원문과 비교해서 고치거나 승인해요.</p>
                  </div>
                </li>
              </ul>
            </section>
          </div>

          <aside class="rv__side">
            <PdfPreview v-model:page="page" :notice="notice" :focus-id="focusId" @ready="hasPdf = $event" />
          </aside>
        </div>
      </template>
    </div>

    <RuleEditModal v-if="editing" :notice="notice" :rule="editing" @close="editing = null" @saved="onSaved" />
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '../../components/common/AppIcon.vue'
import PdfPreview from '../../components/admin/PdfPreview.vue'
import RuleEditModal from '../../components/admin/RuleEditModal.vue'
import { getReview, getReviews, approveReview, retryExtraction } from '../../api/admin'
import { REVIEW_STATUS, RULE_CHECK, VALUE_STATE, byApplyStart, fmtAt, ruleText } from '../../constants/admin'
import { period } from '../../utils/format'
import { useUiStore } from '../../stores/ui'

const route = useRoute()
const router = useRouter()
const ui = useUiStore()

const notice = ref(null)    // 이 공고 (조건 · 추출 기록 포함)
const original = ref(null)  // 정정공고면 원 공고
const others = ref([])      // 다른 확인 필요 공고 ('다음 공고 검수'용)
const loading = ref(true)
const error = ref('')
const busy = ref(false)     // 확인 · 승인 · 다시 추출 중이면 버튼을 잠가요
const editing = ref(null)   // 고치기 창을 연 조건
const page = ref(1)         // 오른쪽 공고문에서 보는 쪽
const focusId = ref(null)   // 색칠해서 보여 줄 조건
const hasPdf = ref(false)   // 오른쪽에 공고문 PDF를 불러왔는지 ('N쪽 보기' 버튼을 보여 줄지)

const isReview = computed(() => notice.value?.extractStatus === 'REVIEW_REQUIRED')
const warns = computed(() => notice.value?.rules.filter((r) => r.check === 'WARN').length ?? 0)
const canApprove = computed(() => notice.value?.rules.length > 0) // 조건이 있으면 승인할 수 있어요 (백엔드 26번 기준)
const next = computed(() => others.value[0] ?? null)
const backTo = computed(() => ({ path: '/admin/reviews', query: { tab: notice.value?.extractStatus === 'APPROVED' ? 'APPROVED' : 'REVIEW_REQUIRED' } }))
const approvedText = computed(() => {
  const n = notice.value
  return n.approvedBy === 'AUTO'
    ? `검증을 통과해서 ${fmtAt(n.approvedAt)}에 자동으로 승인됐어요.`
    : `${n.approvedBy} 님이 ${fmtAt(n.approvedAt)}에 승인했어요.`
})

// 원 공고와 비교 표: 조건 이름별로 원 공고 값 → 정정공고 값
const diffRows = computed(() => {
  if (!original.value) return []
  const a = original.value.rules
  const b = notice.value.rules
  const labels = [...new Set([...a, ...b].map((r) => r.label))]
  return labels.map((label) => {
    const ra = a.find((r) => r.label === label)
    const rb = b.find((r) => r.label === label)
    const before = ra ? ruleText(ra) : '없음'
    const after = rb ? ruleText(rb) : '없음'
    return { label, before, after, changed: before !== after }
  })
})

// 처음 열 때는 확인 필요 조건이 있는 쪽을 보여 줘요
function pickStartPage(n) {
  const w = n.rules.find((r) => r.check === 'WARN' && r.quotePage) || n.rules.find((r) => r.quotePage)
  page.value = w ? w.quotePage : 1
  focusId.value = w && w.check === 'WARN' ? w.ruleId : null
}

// 공고 · 원 공고 · 다음 공고 후보를 불러와요
async function load() {
  loading.value = true
  error.value = ''
  editing.value = null
  original.value = null
  try {
    const { data } = await getReview(route.params.id)
    notice.value = data
    pickStartPage(data)
    if (data.originalNoticeId) {
      try {
        original.value = (await getReview(data.originalNoticeId)).data
      } catch {
        original.value = null // 원 공고를 못 불러와도 이 공고 검수는 할 수 있어요
      }
    }
    const rv = await getReviews('REVIEW_REQUIRED')
    others.value = rv.data.filter((x) => x.noticeId !== data.noticeId).sort(byApplyStart)
  } catch (e) {
    notice.value = null
    error.value = e.message || ''
  } finally {
    loading.value = false
  }
}

// 고치기 · 확인 뒤에는 공고만 다시 받아요 (보던 쪽은 그대로)
async function reloadNotice() {
  notice.value = (await getReview(route.params.id)).data
}

// '다음 공고 검수'처럼 같은 화면에서 번호만 바뀌어도 다시 불러와요
watch(() => route.params.id, (id) => { if (id) load() }, { immediate: true })

// 'N쪽 보기': 그 쪽으로 넘기고 근거 문장에 색칠. 좁은 화면이면 공고문까지 내려가요
function showPage(r) {
  page.value = r.quotePage
  focusId.value = r.ruleId
  if (window.matchMedia('(max-width:1100px)').matches) {
    document.getElementById('pdfv')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

// SH 초안의 날짜 글자(2026-12-14T10:00 · 2026-12-14)를 화면용으로
function draftAt(v) {
  return v ? v.replace('T', ' ').replaceAll('-', '.') : '없음'
}

// SH 초안의 'N쪽 보기': 그 쪽으로 넘겨요 (색칠할 조건은 없어요)
function showDraftPage(p) {
  page.value = p
  focusId.value = null
  if (window.matchMedia('(max-width:1100px)').matches) {
    document.getElementById('pdfv')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

async function onSaved(rule) {
  editing.value = null
  if (rule.quotePage) {
    page.value = rule.quotePage
    focusId.value = rule.ruleId
  }
  ui.toast('조건을 고쳤어요. 수정 이력에 남았어요')
  await reloadNotice()
}



// 승인: 확인창 → 승인하면 판정에 쓰여요
function approve() {
  ui.openModal({
    title: '이 공고를 승인할까요?',
    body: notice.value.source === 'SH'
      ? '승인하면 이 조건들이 사용자 판정에 쓰이고, 접수 일정 · 공급정보 초안이 공고에 저장돼 사이트에 공개돼요. 승인한 기록은 수정 이력에 남아요.'
      : '승인하면 이 조건들이 사용자 판정에 바로 쓰여요. 승인한 기록은 수정 이력에 남아요.',
    ok: '승인하기',
    onOk: async () => {
      busy.value = true
      try {
        await approveReview(notice.value.noticeId)
        ui.toast('승인했어요. 이제 판정에 쓰여요')
                // 승인한 공고는 검수 상세(24)에서 더는 안 보여요 → 다음 공고나 목록으로 가요
        await router.push(next.value ? `/admin/reviews/${next.value.noticeId}` : '/admin/reviews')
      } catch (e) {
        ui.toast(e.message || '승인하지 못했어요', 'error')
      } finally {
        busy.value = false
      }
    },
  })
}

// 다시 추출: API가 아직 없어서 안내만 떠요 (docs/07 관리자 목업 8번)
async function retry() {
  busy.value = true
  try {
    await retryExtraction(notice.value.noticeId)
    ui.toast('다시 추출하도록 넣었어요')
  } catch (e) {
    ui.toast(e.message || '다시 추출하지 못했어요', 'error')
  } finally {
    busy.value = false
  }
}
</script>