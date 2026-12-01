<template>
  <div>
    <div class="page-head">
      <div>
        <h1 class="page-title">대시보드</h1>
        <p class="page-desc">{{ todayText }} 기준 공고 처리 현황이에요. 확인 필요 공고는 접수 시작 전에 처리해 주세요.</p>
      </div>
      <div class="page-act">
        <RouterLink class="btn btn--secondary btn--sm" to="/admin/sh-notices"><AppIcon name="upload" />SH 공고 등록</RouterLink>
        <RouterLink v-if="reviews[0]" class="btn btn--primary btn--sm" :to="`/admin/reviews/${reviews[0].noticeId}`">
          검수 시작하기<AppIcon name="arrow-right" />
        </RouterLink>
      </div>
    </div>

    <p v-if="loading" class="empty">불러오는 중이에요</p>
    <section v-else-if="error" class="card">
      <div class="empty">
        <AppIcon name="alert" /><b>불러오지 못했어요</b>{{ error }}
        <br><button type="button" class="btn btn--secondary btn--sm" @click="load">다시 시도</button>
      </div>
    </section>

    <template v-else>
      <!-- 숫자 칸 3개 ('추출 대기'는 11-26 결정으로 없앴어요. 추출 실패도 확인 필요에 들어가요) -->
      <div class="kpis">
        <RouterLink class="kpi" :class="{ 'kpi--warn': reviews.length }" to="/admin/reviews">
          <span class="kpi__label"><AppIcon name="alert" />확인 필요 공고</span>
          <span class="kpi__value num">{{ reviews.length }}<small>건</small></span>
          <span class="kpi__sub">{{ reviewSub }}</span>
        </RouterLink>
        <RouterLink class="kpi" :to="{ path: '/admin/reviews', query: { tab: 'APPROVED' } }">
          <span class="kpi__label"><AppIcon name="shield" />승인된 공고</span>
          <span class="kpi__value num">{{ approved.length }}<small>건</small></span>
          <span class="kpi__sub">자동 승인 {{ autoCount }} · 관리자 승인 {{ approved.length - autoCount }}</span>
        </RouterLink>
        <RouterLink class="kpi" to="/admin/logs">
          <span class="kpi__label"><AppIcon name="history" />이번 주 수정 · 승인</span>
          <span class="kpi__value num">{{ weekLogs.length }}<small>건</small></span>
          <span class="kpi__sub">수정 · 확인 {{ weekLogs.length - weekApprove }} · 승인 {{ weekApprove }}</span>
        </RouterLink>
      </div>

      <div class="dash">
        <!-- 먼저 처리할 공고: 접수 시작이 가까운 4건 -->
        <section class="card">
          <div class="card__head">
            <div><h2 class="card__title">먼저 처리할 공고</h2><p class="card__desc">접수 시작이 가까운 순서예요</p></div>
            <RouterLink class="more" to="/admin/reviews">전체 {{ reviews.length }}건<AppIcon name="chevron-right" /></RouterLink>
          </div>
          <ul v-if="reviews.length" class="plist">
            <li v-for="n in reviews.slice(0, 4)" :key="n.noticeId">
              <RouterLink :to="`/admin/reviews/${n.noticeId}`">
                <div class="plist__main">
                  <div class="nrow__tags">
                    <span class="tag tag--brand">{{ n.source }}</span>
                    <span class="tag tag--type">{{ n.supplyType || '유형 추출 전' }}</span>
                    <span v-if="n.originalNoticeId" class="tag tag--line">정정공고</span>
                  </div>
                  <span class="plist__title">{{ n.title }}</span>
                  <span class="why" :class="{ 'why--no': !n.ruleCount }">
                    <AppIcon :name="n.ruleCount ? 'alert' : 'x'" />{{ n.reviewReason }}<template v-if="n.warnCount"> · 남은 조건 {{ n.warnCount }}개</template>
                  </span>
                </div>
                <div class="plist__side">
                  <span :class="startBadge(n).cls">{{ startBadge(n).text }}</span>
                  <span v-if="n.applyStartDate" class="num">{{ monthDay(n.applyStartDate) }} 접수 시작</span>
                </div>
              </RouterLink>
            </li>
          </ul>
          <div v-else class="empty"><AppIcon name="check" /><b>확인할 공고가 없어요</b>새 공고는 검증을 통과하면 바로 승인돼요.</div>
        </section>

        <!-- 추출 결과: 최근 7일 추출을 통과 / 확인 필요로 나눈 막대 -->
        <section class="card">
          <div class="card__head">
            <div><h2 class="card__title">추출 결과</h2><p class="card__desc">최근 7일 · 추출한 공고 {{ exTotal }}건</p></div>
          </div>
          <div class="card__body">
            <div class="sbar" role="group" aria-label="최근 7일 추출 결과">
              <span v-if="exPass" class="sbar__p sbar__p--ok" :style="{ flex: exPass }" tabindex="0"
                    :aria-label="`검증 통과 ${exPass}건, ${pct(exPass)}%`" :data-tip="`검증 통과 ${exPass}건 · ${pct(exPass)}%`">
                {{ pct(exPass) >= 12 ? pct(exPass) + '%' : '' }}
              </span>
              <span v-if="stats.extraction.review" class="sbar__p sbar__p--chk" :style="{ flex: stats.extraction.review }" tabindex="0"
                    :aria-label="`확인 필요 ${stats.extraction.review}건, ${pct(stats.extraction.review)}%`"
                    :data-tip="`확인 필요 ${stats.extraction.review}건 · ${pct(stats.extraction.review)}%`">
                {{ pct(stats.extraction.review) >= 12 ? pct(stats.extraction.review) + '%' : '' }}
              </span>
            </div>
            <ul class="legend">
              <li><i class="legend__sw legend__sw--ok"></i>검증 통과 (자동 승인)</li>
              <li><i class="legend__sw legend__sw--chk"></i>확인 필요 (관리자 검수)</li>
            </ul>
            <table class="atable atable--mini">
              <tbody>
                <tr><td>1차 추출(Haiku)에서 통과</td><td class="num">{{ stats.extraction.first }}건</td></tr>
                <tr><td>재추출(Sonnet)에서 통과</td><td class="num">{{ stats.extraction.second }}건</td></tr>
                <tr><td>재추출해도 실패 → 확인 필요</td><td class="num">{{ stats.extraction.review }}건</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- 오늘 실행한 배치 -->
        <section class="card">
          <div class="card__head">
            <div><h2 class="card__title">수집 · 추출 실행</h2><p class="card__desc">오늘 실행한 자동 작업(배치)이에요</p></div>
          </div>
          <ul class="blist">
            <li v-for="b in stats.batches" :key="b.name">
              <span class="bdot" :class="`bdot--${b.status}`"><AppIcon :name="b.status === 'ok' ? 'check' : 'alert'" /></span>
              <div class="blist__main">
                <div class="blist__top"><b>{{ b.name }}</b><span class="num mute">{{ fmtAt(b.at) }}</span></div>
                <p>{{ b.summary }}</p>
                <p v-if="b.note" class="blist__note" :class="{ 'is-warn': b.status !== 'ok' }">{{ b.note }}</p>
              </div>
              <span class="res" :class="b.status === 'ok' ? 'res--met' : 'res--check'">{{ b.status === 'ok' ? '완료' : '일부 실패' }}</span>
            </li>
          </ul>
        </section>

        <!-- AI 사용량 -->
        <section class="card card--clip">
          <div class="card__head">
            <div><h2 class="card__title">AI 사용량</h2><p class="card__desc">{{ monthText }} · 조건 추출에 쓴 토큰</p></div>
          </div>
          <table class="atable">
            <thead><tr><th>모델</th><th class="r">실행</th><th class="r">입력 토큰</th><th class="r">출력 토큰</th></tr></thead>
            <tbody>
              <tr v-for="u in stats.aiUsage" :key="u.model">
                <td><b>{{ u.model }}</b><br><span class="mute">{{ u.stage }}</span></td>
                <td class="num r">{{ u.runs }}회</td>
                <td class="num r">{{ u.inputTokens.toLocaleString('ko-KR') }}</td>
                <td class="num r">{{ u.outputTokens.toLocaleString('ko-KR') }}</td>
              </tr>
            </tbody>
          </table>
          <p class="card__note">공고마다 한 번 뽑아서 저장해요. 재추출은 검증에 실패한 공고만 해요.</p>
        </section>

        <!-- 최근 수정 이력 4줄 -->
        <section class="card">
          <div class="card__head">
            <div><h2 class="card__title">최근 수정 이력</h2><p class="card__desc">누가 · 언제 · 무엇을 바꿨는지 남아요</p></div>
            <RouterLink class="more" to="/admin/logs">전체 보기<AppIcon name="chevron-right" /></RouterLink>
          </div>
          <ul class="mlog">
            <li v-for="(l, i) in logs.slice(0, 4)" :key="i">
              <span class="num">{{ fmtAt(l.loggedAt) }}</span>
              <div><b>{{ l.admin }}</b> · {{ logWhat(l) }}<small>{{ l.noticeTitle }}</small></div>
            </li>
            <li v-if="!logs.length">아직 기록이 없어요</li>
          </ul>
        </section>

        <!-- 회원 수 (개인정보 값은 보여 주지 않아요) -->
        <section class="card">
          <div class="card__head">
            <div><h2 class="card__title">회원 · 이용</h2><p class="card__desc">{{ todayText }} 기준</p></div>
          </div>
          <div class="card__body">
            <dl class="kv kv--2">
              <div><dt>전체 회원</dt><dd class="num">{{ stats.members.total }}명</dd></div>
              <div><dt>추가 정보 입력</dt><dd class="num">{{ stats.members.profile }}명<small>전체의 {{ profilePct }}%</small></dd></div>
              <div><dt>새 공고 알림 받기</dt><dd class="num">{{ stats.members.alarm }}명</dd></div>
              <div><dt>챗봇 이용 동의</dt><dd class="num">{{ stats.members.chatConsent }}명</dd></div>
            </dl>
            <p class="field__hint" style="margin-top:12px">회원의 소득 · 자산 같은 개인정보는 관리자 화면에 보여 주지 않아요.</p>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import AppIcon from '../../components/common/AppIcon.vue'
import { getReviews, getReviewLogs, getAdminStats } from '../../api/admin'
import { byApplyStart, fmtAt, startBadge, withinDays } from '../../constants/admin'
import { daysLeft, monthDay } from '../../utils/format'

const reviews = ref([])   // 확인 필요 공고 (접수 시작이 가까운 순)
const approved = ref([])  // 승인된 공고
const logs = ref([])      // 수정 이력 (새 기록이 위)
const stats = ref(null)   // 대시보드 숫자 (명세에 API가 없어요)
const loading = ref(true)
const error = ref('')

// 4가지를 한 번에 불러와요. 하나라도 실패하면 '다시 시도'
async function load() {
  loading.value = true
  error.value = ''
  try {
    const [r, a, l, s] = await Promise.all([getReviews('REVIEW_REQUIRED', { withCounts: true }), getReviews('APPROVED'), getReviewLogs(), getAdminStats()])
    reviews.value = r.data.sort(byApplyStart)
    approved.value = a.data
    logs.value = l.data
    stats.value = s.data
  } catch (e) {
    error.value = e.message || '잠시 후 다시 시도해 주세요.'
  } finally {
    loading.value = false
  }
}
onMounted(load)

const now = new Date()
const todayText = `${now.getMonth() + 1}월 ${now.getDate()}일`
const monthText = `${now.getMonth() + 1}월`

// 확인 필요 칸 아래 글: 급한 공고 수 + 추출 실패 수
const reviewSub = computed(() => {
  const soon = reviews.value.filter((n) => n.applyStartDate && daysLeft(n.applyStartDate) <= 3).length
  const failed = reviews.value.filter((n) => !n.ruleCount).length
  const first = soon ? `접수 시작 3일 이내 ${soon}건` : '급한 공고는 없어요'
  return failed ? `${first} · 추출 실패 ${failed}건` : first
})
const autoCount = computed(() => approved.value.filter((n) => n.approvedBy === 'AUTO').length)
const weekLogs = computed(() => logs.value.filter((l) => withinDays(l.loggedAt, 7)))
const weekApprove = computed(() => weekLogs.value.filter((l) => l.kind === 'APPROVE').length)

// 추출 결과 막대
const exPass = computed(() => stats.value.extraction.first + stats.value.extraction.second)
const exTotal = computed(() => exPass.value + stats.value.extraction.review)
const pct = (v) => (exTotal.value ? Math.round((v / exTotal.value) * 100) : 0)

const profilePct = computed(() => {
  const m = stats.value.members
  return m.total ? Math.round((m.profile / m.total) * 100) : 0
})

// 수정 이력 한 줄 요약: '소득 수정' / '자동차 확인' / '공고 승인'
function logWhat(l) {
  if (l.kind === 'APPROVE') return '공고 승인'
  return `${l.ruleLabel} ${l.kind === 'EDIT' ? '수정' : '확인'}`
}
</script>