<template>
  <!-- 신청현황: LH가 공지사항에 신청(접수)현황을 올린 공고에서만 보여요 -->
  <section v-if="posts.length" class="card">
    <div class="card__head">
      <div>
        <h2 class="card__title">신청현황</h2>
        <p class="card__desc">LH가 공지사항에 올린 신청현황 파일의 숫자예요. 실시간 값이 아니고, 글이 올라온 날 기준이에요. 경쟁률은 신청자 수를 모집 인원으로 나눈 값이에요.</p>
      </div>
    </div>

    <!-- 글마다 한 묶음. 접수 도중과 최종 현황이 따로 올라오면 둘 다 보여요 -->
    <div v-for="(p, i) in posts" :key="i" class="as__post">
      <div class="as__head">
        <span class="badge" :class="stageView(p.stage).badge">{{ stageView(p.stage).label }}</span>
        <a class="as__title" :href="p.url" target="_blank" rel="noopener noreferrer">{{ p.title }}</a>
        <span class="as__date">{{ p.postedDate }} 게시</span>
      </div>
      <table class="utable">
        <thead>
          <tr><th>단지 · 주택형</th><th>{{ p.basis || '모집 인원' }}</th><th>신청자</th><th>경쟁률</th></tr>
        </thead>
        <tbody>
          <tr v-for="(r, j) in p.rows" :key="j">
            <td>{{ [r.complexName, r.houseType, r.groupName].filter(Boolean).join(' · ') }}</td>
            <td class="num">{{ count(r.recruitCount) }}</td>
            <td class="num">{{ count(r.applicantCount) }}</td>
            <td class="num">
              <template v-if="r.rate == null">—</template>
              <template v-else>
                <b>{{ Number(r.rate).toLocaleString('ko-KR', { maximumFractionDigits: 2 }) }} : 1</b>
                <!-- 접수 도중 숫자는 더 늘 수 있어서 최종 현황에서만 미달을 표시해요 -->
                <span v-if="p.stage === 'FINAL' && r.applicantCount < r.recruitCount" class="as__under">미달</span>
              </template>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script setup>
import { ref, watch } from 'vue'
import { getNoticeApplyStatus } from '../../api/notice'

const props = defineProps({
  noticeId: { type: [String, Number], required: true },
})

const posts = ref([])   // 응답 data.posts
let seq = 0             // 다른 공고로 넘어가면 이전 공고의 늦은 응답은 버려요

const STAGES = {
  FINAL: { label: '최종', badge: 'badge--ok' },
  INTERIM: { label: '접수 중', badge: 'badge--chk' },
}
function stageView(stage) {
  return STAGES[stage] ?? { label: '현황', badge: 'badge--neutral' }
}

function count(n) {
  return n == null ? '—' : n.toLocaleString('ko-KR')
}

// 신청현황이 없거나 불러오지 못하면 카드를 숨겨요 (공고 상세의 다른 내용은 그대로 보여야 해서요)
async function load() {
  const my = ++seq
  posts.value = []
  try {
    const { data } = await getNoticeApplyStatus(props.noticeId)
    if (my === seq) posts.value = data?.posts ?? []
  } catch {
    if (my === seq) posts.value = []
  }
}

watch(() => props.noticeId, load, { immediate: true })
</script>

<style scoped>
.as__post { padding: 14px 0 6px; border-top: 1px solid var(--line-2); }
.as__head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 0 24px 10px; }
.as__title { flex: 1 1 240px; min-width: 0; font-size: 14px; line-height: 1.5; color: var(--ink); text-decoration: underline; text-underline-offset: 3px; }
.as__date { font-size: 12.5px; color: var(--mute); white-space: nowrap; }
.as__under { margin-left: 6px; font-size: 12.5px; color: var(--mute); }
@media (max-width: 720px) {
  .as__head { padding-left: 20px; padding-right: 20px; }
}
</style>
