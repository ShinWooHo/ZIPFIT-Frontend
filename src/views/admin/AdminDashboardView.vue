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
      <!-- 숫자 칸 3개: 모두 실제 API 값 (22 검수 목록 · 46 SH 등록 목록 · 26 수정 이력) -->
      <div class="kpis">
        <RouterLink class="kpi" :class="{ 'kpi--warn': reviews.length }" to="/admin/reviews">
          <span class="kpi__label"><AppIcon name="alert" />확인 필요 공고</span>
          <span class="kpi__value num">{{ reviews.length }}<small>건</small></span>
          <span class="kpi__sub">{{ reviewSub }}</span>
        </RouterLink>
        <RouterLink class="kpi" to="/admin/sh-notices">
          <span class="kpi__label"><AppIcon name="shield" />SH 공고</span>
          <span class="kpi__value num">{{ shNotices.length }}<small>건</small></span>
          <span class="kpi__sub">공개 {{ shCount('APPROVED') }} · 검수 필요 {{ shCount('REVIEW_REQUIRED') }} · AI 추출 중 {{ shCount('PENDING') }}</span>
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

        <!-- 공고 현황: 10번 지역별 공고 수를 더한 값 (공고 목록과 같은 기준) -->
        <section class="card">
          <div class="card__head">
            <div><h2 class="card__title">공고 현황</h2><p class="card__desc">공고 목록과 같은 기준이에요</p></div>
            <RouterLink class="more" to="/notices">공고 목록<AppIcon name="chevron-right" /></RouterLink>
          </div>
          <div class="card__body">
            <dl class="kv kv--2">
              <div><dt>목록에 나오는 공고</dt><dd class="num">{{ openTotal }}건<small>접수 중 · 접수 예정</small></dd></div>
              <div><dt>마감 포함 전체</dt><dd class="num">{{ allTotal }}건</dd></div>
            </dl>
            <p v-if="topRegions.length" class="field__hint" style="margin-top:12px">
              공고 많은 지역: <template v-for="(r, i) in topRegions" :key="r.region">{{ i ? ' · ' : '' }}{{ r.region }} {{ r.openCount }}건</template>
            </p>
            <p class="field__hint" style="margin-top:6px">지역이 비어 있는 SH 공고는 이 숫자에 들어가지 않아요.</p>
          </div>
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
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import AppIcon from '../../components/common/AppIcon.vue'
import { getReviews, getReviewLogs } from '../../api/admin'
import { listShNotices } from '../../api/shNotice'
import { getRegionCounts } from '../../api/notice'
import { byApplyStart, fmtAt, startBadge, withinDays } from '../../constants/admin'
import { daysLeft, monthDay } from '../../utils/format'

// 실제 API로 받는 값만 써요. 추출 통계 · 배치 실행 · AI 사용량 · 회원 수는 API가 없어서 화면에서 뺐어요
const reviews = ref([])    // 확인 필요 공고 (접수 시작이 가까운 순)
const logs = ref([])       // 수정 이력 (새 기록이 위)
const shNotices = ref([])  // 등록된 SH 공고 (46번, 공고마다 추출 · 검수 상태가 같이 와요)
const regions = ref([])    // 지역별 공고 수 (10번)
const loading = ref(true)
const error = ref('')

// 46번은 한 쪽에 10건씩 줘요. 끝까지 넘겨서 모으고, PDF가 여러 개인 공고는 같은 공고가 여러 줄로 와서 공고 번호로 하나만 남겨요
async function loadShNotices() {
  const items = []
  for (let page = 0; page < 20; page++) {
    const res = await listShNotices(page)
    items.push(...res.data.items)
    if (!res.data.hasNext) break
  }
  return [...new Map(items.map((n) => [n.noticeId, n])).values()]
}

// 4가지를 한 번에 불러와요. 하나라도 실패하면 '다시 시도'
async function load() {
  loading.value = true
  error.value = ''
  try {
    const [r, l, sh, rc] = await Promise.all([
      getReviews('REVIEW_REQUIRED', { withCounts: true }),
      getReviewLogs(),
      loadShNotices(),
      getRegionCounts(),
    ])
    reviews.value = r.data.sort(byApplyStart)
    logs.value = l.data
    shNotices.value = sh
    regions.value = rc.data
  } catch (e) {
    error.value = e.message || '잠시 후 다시 시도해 주세요.'
  } finally {
    loading.value = false
  }
}
onMounted(load)

const now = new Date()
const todayText = `${now.getMonth() + 1}월 ${now.getDate()}일`

// 확인 필요 칸 아래 글: 급한 공고 수 + 추출 실패 수
const reviewSub = computed(() => {
  const soon = reviews.value.filter((n) => n.applyStartDate && daysLeft(n.applyStartDate) <= 3).length
  const failed = reviews.value.filter((n) => !n.ruleCount).length
  const first = soon ? `접수 시작 3일 이내 ${soon}건` : '급한 공고는 없어요'
  return failed ? `${first} · 추출 실패 ${failed}건` : first
})
const weekLogs = computed(() => logs.value.filter((l) => withinDays(l.loggedAt, 7)))
const weekApprove = computed(() => weekLogs.value.filter((l) => l.kind === 'APPROVE').length)

// SH 공고 상태별 수: PENDING(AI 추출 중) · REVIEW_REQUIRED(검수 필요) · APPROVED(공개)
const shCount = (status) => shNotices.value.filter((n) => n.extractStatus === status).length

// 공고 현황: 지역별 수를 모두 더함. openCount = 목록이 기본으로 보여 주는 공고, totalCount = 마감 포함
const openTotal = computed(() => regions.value.reduce((sum, r) => sum + Number(r.openCount || 0), 0))
const allTotal = computed(() => regions.value.reduce((sum, r) => sum + Number(r.totalCount || 0), 0))
const topRegions = computed(() =>
  regions.value.filter((r) => r.openCount > 0).sort((a, b) => b.openCount - a.openCount).slice(0, 3))

// 수정 이력 한 줄 요약: '소득 수정' / '자동차 확인' / '공고 승인'
function logWhat(l) {
  if (l.kind === 'APPROVE') return '공고 승인'
  return `${l.ruleLabel} ${l.kind === 'EDIT' ? '수정' : '확인'}`
}
</script>