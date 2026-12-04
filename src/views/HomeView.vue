<template>
  <!-- 1. 첫 소개 -->
  <section class="hero">
    <div class="container hero__in">
      <div>
        <h1 v-reveal>LH·SH 임대 공고,<br /><em>신청할 수 있는지 확인하세요</em></h1>
        <p class="hero__lead" v-reveal="0.08">
          내 정보를 공고문 조건과 비교해 <b>충족 · 불충족 · 확인 필요</b>로 보여 드려요. 조건마다 공고문 <b>원문과 쪽수</b>를 함께 붙여요.
        </p>
        <div class="hero__cta" v-reveal="0.16">
          <RouterLink class="btn btn--primary btn--lg" :to="cta.to">{{ cta.label }}<AppIcon name="arrow-right" /></RouterLink>
          <RouterLink v-if="showBrowse" class="btn btn--secondary btn--lg" to="/notices">공고 둘러보기</RouterLink>
        </div>
        <ul class="hero__points" v-reveal="0.24">
          <li v-for="p in POINTS" :key="p.title"><b><AppIcon :name="p.icon" />{{ p.title }}</b>{{ p.desc }}</li>
        </ul>
      </div>

      <!-- 오른쪽: 판정 결과 예시 (고정된 예시라 실제 판정과는 관계없어요) -->
      <div class="hv" aria-label="판정 결과 예시" v-reveal="0.25">
        <article class="hv__card">
          <div class="hv__top">
            <div class="hv__tags"><span class="tag tag--type">행복주택</span><span class="tag tag--line">예비신혼</span></div>
            <span class="tag tag--brand">판정 화면 예시</span>
          </div>
          <h3>2026년 2차 서울 행복주택 입주자 모집</h3>
          <p class="hv__org">LH 서울지역본부 · <span class="num">412호</span></p>
          <div class="hv__v">
            <span class="hv__box"><AppIcon name="check" /></span>
            <div><b>신청할 수 있어요</b><small>조건 5개를 모두 충족했어요</small></div>
          </div>
          <ul class="hv__conds">
            <li v-for="c in EXAMPLE_CONDS" :key="c"><span>{{ c }}</span><span class="res res--met"><AppIcon name="check" />충족</span></li>
          </ul>
          <p class="hv__quote">“입주자모집공고일 현재 무주택세대구성원”<span>원문 근거 · 공고문 4쪽</span></p>
        </article>
      </div>
    </div>
  </section>

  <!-- 추천: 로그인 + 추가 정보 있음 + 신청 가능한 공고가 있을 때만 (고르는 기준은 useRecommend.js) -->
  <section v-if="loaded && top.length" class="sec sec--first">
    <div class="container">
      <div class="sec__head" v-reveal>
        <div>
          <h2 class="sec__title">나에게 맞는 공고</h2>
          <p class="sec__desc">신청 가능한 공고 중 내 순위가 높은 순, 같으면 마감이 가까운 순으로 골랐어요</p>
        </div>
        <RouterLink class="more" to="/notices">전체 보기<AppIcon name="arrow-right" /></RouterLink>
      </div>
      <!-- 마감 날짜는 카드에 이미 있어서, 이유 배지는 조건 충족 · 순위만 보여 줘요 -->
      <div class="ncards">
        <NoticeCard v-for="(r, i) in top" :key="r.notice.noticeId" :notice="r.notice"
          :reasons="r.reasons.filter((w) => w.kind !== 'date')" v-reveal="(i % 3) * 0.1" />
      </div>
    </div>
  </section>

  <section v-if="loaded && recent.length" class="sec" :class="top.length ? 'sec--next' : 'sec--first'">
    <div class="container">
      <div class="sec__head" v-reveal>
        <div>
          <h2 class="sec__title">최근 공고</h2>
        </div>
        <RouterLink class="more" to="/notices">전체 보기<AppIcon name="arrow-right" /></RouterLink>
      </div>
      <!-- 같은 줄의 카드는 0.1초씩 늦게 올라와요 -->
      <div class="ncards">
        <NoticeCard v-for="(n, i) in recent" :key="n.noticeId" :notice="n" v-reveal="(i % 3) * 0.1" />
      </div>
    </div>
  </section>

  <!-- 3. 이용 방법 -->
  <section class="sec sec--white">
    <div class="container">
      <div class="sec__head sec__head--center" v-reveal>
        <h2 class="sec__title">세 단계면 내 판정 결과가 나와요</h2>
      </div>
      <ol class="steps">
        <li v-for="(s, i) in STEPS" :key="s.n" class="step" v-reveal="(i % 3) * 0.1">
          <span class="step__n">STEP {{ s.n }}</span>
          <span class="step__ic"><AppIcon :name="s.icon" /></span>
          <h3>{{ s.title }}</h3>
          <p>{{ s.desc }}</p>
        </li>
      </ol>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { getNotices } from '../api/notice'
import { getProfile } from '../api/profile'
import { getJudgments } from '../api/judgment'
import { readRecommendInput, useRecommend } from '../composables/useRecommend'
import AppIcon from '../components/common/AppIcon.vue'
import NoticeCard from '../components/notice/NoticeCard.vue'

const auth = useAuthStore()
const notices = ref([])
const hasProfile = ref(false) // 추가 정보를 저장했는지 (실제 API로 확인)
const loaded = ref(false)     // 추천까지 다 고른 뒤에 공고 구역을 보여 줘요 (최근 공고가 6개 → 3개로 바뀌며 화면이 튀지 않게)
const { top, loadCandidates, applyRanks } = useRecommend()

// 최근 공고: 추천이 있으면 추천에 나온 공고는 빼고 3개, 없으면 6개
const recent = computed(() => {
  const picked = new Set(top.value.map((r) => r.notice.noticeId))
  const rest = notices.value.filter((n) => !picked.has(n.noticeId))
  return picked.size ? rest.slice(0, 3) : rest
})

// 첫 소개 아래 세 가지
const POINTS = [
  { icon: 'list-check', title: '3가지로 판정', desc: '충족 · 불충족 · 확인 필요' },
  { icon: 'file', title: '원문 근거', desc: '조건마다 공고문 쪽수까지' },
  { icon: 'external', title: '확인 사이트 안내', desc: '모르는 값은 바로 찾아보게' },
]
// 오른쪽 예시 카드의 조건 3개
const EXAMPLE_CONDS = ['무주택 세대구성원', '소득: 도시근로자 월평균 100% 이하', '총자산 3억 4,500만원 이하']
// 이용 방법 세 단계
const STEPS = [
  { n: '01', icon: 'user', title: '회원가입', desc: '이메일과 혼인 여부만 넣으면 가입할 수 있어요.' },
  { n: '02', icon: 'list-check', title: '추가 정보 입력', desc: '가입한 뒤 my에서 소득·자산처럼 판정에 필요한 8가지를 넣어요. 모르는 값은 항목마다 연결된 사이트에서 바로 찾아볼 수 있고, 가구원 정보처럼 확인이 어려운 값은 ‘모름’으로 둘 수 있어요.' },
  { n: '03', icon: 'shield', title: '판정 결과 확인', desc: '공고마다 충족·불충족·확인 필요를 원문 근거와 함께 보여 드려요.' },
]

// 첫 버튼: 비회원 → 회원가입, 추가 정보 없음 → my, 다 있음 → 공고(내 판정 결과)
const cta = computed(() => {
  if (!auth.isLoggedIn) return { to: '/signup', label: '회원가입하고 판정 받기' }
  if (!hasProfile.value) return { to: '/my?go=me-profile', label: 'my에서 추가 정보 입력하기' }
  return { to: '/notices', label: '내 판정 결과 보기' }
})
// 판정까지 볼 수 있는 회원에게는 두 번째 버튼을 안 보여 줘요
const showBrowse = computed(() => !(auth.isLoggedIn && hasProfile.value))

// 추천 고르기: 전체 공고 판정(API 15)을 불러서 신청 가능한 공고로 줄을 세워요. 실패하면 추천 없이 최근 공고만 보여 줘요
async function loadRecommend() {
  try {
    const { data } = await getJudgments()
    if (!Array.isArray(data)) return // 배열이 아니면 백엔드가 아닌 곳의 응답이에요
    await loadCandidates(Object.fromEntries(data.map((j) => [j.noticeId, j.status])))
    await applyRanks(readRecommendInput()) // 공고 목록에서 넣은 거주지 · 청약 횟수가 있으면 같이 써요
  } catch {
    // 추천은 없어도 홈은 보여 줘요
  }
}

onMounted(async () => {
  if (auth.isLoggedIn) {
    const result = await getNotices({ size: 6 }).catch(() => null)
    notices.value = (result?.data.notices ?? []).map((notice) => ({
      ...notice,
      applyStartDate: notice.applyStartDate?.slice(0, 10),
      applyEndDate: notice.applyEndDate?.slice(0, 10),
    }))
    try {
      const p = await getProfile()
      hasProfile.value = !!p.data // 저장 전이면 data가 없어요
    } catch {
      hasProfile.value = false
    }
    if (hasProfile.value) await loadRecommend() // 추가 정보가 없으면 판정이 전부 '확인 필요'라 추천할 게 없어요
  }
  loaded.value = true
})
</script>

<style scoped>
/* 첫 소개 */
.hero{position:relative;overflow:hidden;border-bottom:1px solid var(--line);background:#fff}
.hero__in{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,470px);align-items:center;gap:64px;padding-top:56px;padding-bottom:60px}
.hero h1{font-size:clamp(36px,4.4vw,54px);font-weight:800;line-height:1.16;letter-spacing:-.035em;color:var(--ink)}
.hero h1 em{font-style:normal;color:var(--brand)}
.hero__lead{max-width:540px;margin-top:18px;font-size:18px;line-height:1.65;color:var(--sub)}
.hero__lead b{color:var(--ink);font-weight:700}
.hero__cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
.hero__points{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;max-width:560px;margin-top:40px;padding-top:24px;border-top:1px solid var(--line-2)}
.hero__points li{font-size:13.5px;line-height:1.5;color:var(--mute)}
.hero__points b{display:flex;align-items:center;gap:6px;margin-bottom:4px;font-size:15px;color:var(--ink)}
.hero__points .ic{font-size:17px;color:var(--brand)}

/* 오른쪽 판정 예시 카드 (뒤에 카드 2장을 살짝 겹쳐서 '공고가 여러 장'인 느낌) */
.hv{position:relative;justify-self:end;width:100%;max-width:450px;padding-top:24px}
.hv::before,.hv::after{content:"";position:absolute;left:50%;height:80px;border:1px solid var(--line);border-radius:20px;background:#fff;transform:translateX(-50%)}
.hv::before{top:0;width:84%;background:var(--n-50)}
.hv::after{top:12px;width:92%;box-shadow:var(--sh-1)}
.hv__card{position:relative;z-index:1;padding:22px 24px 20px;border:1px solid var(--line);border-radius:20px;background:#fff;box-shadow:var(--sh-3)}
.hv__top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.hv__tags{display:flex;gap:6px}
.hv__card h3{margin-top:12px;font-size:18px;font-weight:800;line-height:1.4;letter-spacing:-.015em;color:var(--ink)}
.hv__org{margin-top:3px;font-size:13.5px;color:var(--mute)}
.hv__v{display:flex;align-items:center;gap:12px;margin-top:16px;padding:14px 16px;border-radius:14px;background:var(--ok-bg)}
.hv__box{display:grid;place-items:center;flex-shrink:0;width:32px;height:32px;border-radius:50%;background:#fff;color:var(--ok-solid);font-size:17px;box-shadow:0 0 0 1px var(--ok-line),0 2px 6px -2px rgba(11,115,102,.25)}
.hv__box .ic{stroke-width:2.6}
.hv__v b{display:block;font-size:16px;font-weight:800;letter-spacing:-.01em;color:var(--ok)}
.hv__v small{display:block;font-size:13px;color:var(--sub)}
.hv__conds{margin-top:6px}
.hv__conds li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid var(--line-2);font-size:14px;color:var(--text)}
.hv__conds li:last-child{border-bottom:0}
.hv__quote{margin-top:4px;padding:11px 14px;border-left:3px solid var(--brand);border-radius:0 10px 10px 0;background:var(--brand-50);font-size:13.5px;line-height:1.55;color:var(--text)}
.hv__quote span{display:block;margin-top:2px;font-size:12px;font-weight:700;color:var(--brand-hover)}

/* 구역 공통 */
.sec{padding:80px 0}
.sec--white{border-top:1px solid var(--line);border-bottom:1px solid var(--line);background:#fff}
.sec--white:last-child{border-bottom:0}
.sec--first{padding-top:64px}
.sec--next{padding-top:0} /* 추천 바로 아래 최근 공고: 위 구역과 간격이 두 배로 벌어지지 않게 */
.sec__head{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin-bottom:28px}
.sec__head--center{flex-direction:column;align-items:center;text-align:center;margin-bottom:40px}
.sec__title{font-size:28px;font-weight:800;line-height:1.3;letter-spacing:-.025em;color:var(--ink)}
.sec__desc{margin-top:8px;font-size:15.5px;color:var(--mute)}
.more{display:inline-flex;align-items:center;gap:4px;flex-shrink:0;font-size:14.5px;font-weight:700;color:var(--brand)}
.more .ic{font-size:16px;transition:transform .15s}
.more:hover .ic{transform:translateX(3px)}
.ncards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}

/* 이용 방법 */
.steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.step{position:relative;padding:28px 24px 26px;border:1px solid var(--line);border-radius:var(--r-lg);background:var(--n-25)}
.step__n{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:800;letter-spacing:.04em;color:var(--brand)}
.step__n::after{content:"";flex:1;height:1px;background:var(--line)}
.step__ic{display:grid;place-items:center;width:48px;height:48px;margin-top:18px;border-radius:14px;background:#fff;border:1px solid var(--line);color:var(--brand);font-size:22px;box-shadow:var(--sh-1)}
.step h3{margin-top:16px;font-size:18px;font-weight:800;letter-spacing:-.015em;color:var(--ink)}
.step p{margin-top:6px;font-size:14.5px;color:var(--sub)}

/* 화면 너비에 따라 */
@media (max-width:900px){
  .hero__in{grid-template-columns:minmax(0,1fr);gap:40px;padding-top:44px;padding-bottom:52px}
  .hv{justify-self:start}
  .ncards{grid-template-columns:repeat(2,minmax(0,1fr))}
  .steps{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:640px){
  .sec{padding:56px 0}
  .ncards{grid-template-columns:minmax(0,1fr)}
  .hero__lead{font-size:16.5px}
  .hero__points{grid-template-columns:minmax(0,1fr);gap:14px;margin-top:32px}
  .hv__card{padding:18px}
}
</style>
