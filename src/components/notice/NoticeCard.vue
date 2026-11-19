<template>
  <RouterLink class="ncard" :to="`/notices/${notice.noticeId}`">
    <div class="ncard__top">
      <div class="ncard__tags"><NoticeTags :notice="notice" /></div>
      <DdayBadge :end="notice.applyEndDate" />
    </div>
    <h3 class="ncard__title">{{ notice.title }}</h3>
      <p class="ncard__org">{{ notice.source }} · {{ place }}</p>
    <div class="ncard__bot">
      <span class="ncard__period"><AppIcon name="calendar" />{{ period(notice.applyStartDate, notice.applyEndDate) }}</span>
      <!-- 판정 API가 생기면 여기에 내 판정 배지(충족·확인 필요·불충족)를 보여 줘요. 지금은 공급 호수 -->
      <span class="num">{{ notice.supplyCount.toLocaleString('ko-KR') }}호</span>
    </div>
  </RouterLink>
</template>

<script setup>
import { computed } from 'vue'
import AppIcon from '../common/AppIcon.vue'
import NoticeTags from './NoticeTags.vue'
import DdayBadge from './DdayBadge.vue'
import { period } from '../../utils/format'

const props = defineProps({
  notice: { type: Object, required: true },
})

// '화성시'처럼 시·도가 빠진 지역은 앞에 시·도를 붙여요 ('경기 화성시')
const place = computed(() =>
  props.notice.area.startsWith(props.notice.region) ? props.notice.area : `${props.notice.region} ${props.notice.area}`
)
</script>

<style scoped>
.ncard{display:flex;flex-direction:column;padding:20px;border:1px solid var(--line);border-radius:var(--r-lg);background:#fff;box-shadow:var(--sh-1);transition:border-color .15s,box-shadow .2s,transform .2s}
.ncard:hover{border-color:var(--brand-300);box-shadow:var(--sh-2);transform:translateY(-2px)}
.ncard__top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ncard__tags{display:flex;flex-wrap:wrap;gap:6px;min-width:0}
.ncard__title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.9em;margin-top:14px;font-size:16.5px;font-weight:700;line-height:1.45;letter-spacing:-.01em;color:var(--ink)}
.ncard__org{margin-top:6px;font-size:13.5px;color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ncard__bot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:16px;padding-top:14px;border-top:1px solid var(--line-2);font-size:13.5px;color:var(--sub)}
.ncard__bot .ic{font-size:15px;color:var(--faint)}
.ncard__period{display:flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums}
</style>