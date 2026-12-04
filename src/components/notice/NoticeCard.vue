<template>
  <RouterLink class="ncard" :to="`/notices/${notice.noticeId}`">
    <div class="ncard__top">
      <div class="ncard__tags"><NoticeTags :notice="notice" /></div>
      <DdayBadge v-if="notice.applyEndDate" :end="notice.applyEndDate" />
    </div>
    <h3 class="ncard__title">{{ notice.title }}</h3>
    <p class="ncard__org">{{ notice.region }}</p>
    <!-- 추천 이유 (홈 '나에게 맞는 공고'에서만 넘겨요) -->
    <div v-if="reasons.length" class="ncard__why">
      <span v-for="w in reasons" :key="w.text" class="badge" :class="w.badge">{{ w.text }}</span>
    </div>
    <div class="ncard__bot">
      <span class="ncard__period"><AppIcon name="calendar" />{{ notice.applyStartDate && notice.applyEndDate ? period(notice.applyStartDate, notice.applyEndDate) : '일정 미정' }}</span>
      <span>{{ notice.status }}</span>
    </div>
  </RouterLink>
</template>

<script setup>
import AppIcon from '../common/AppIcon.vue'
import NoticeTags from './NoticeTags.vue'
import DdayBadge from './DdayBadge.vue'
import { period } from '../../utils/format'

defineProps({
  notice: { type: Object, required: true },
  reasons: { type: Array, default: () => [] }, // [{ text, badge }] 추천 이유 배지
})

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
.ncard__why{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.ncard__period{display:flex;align-items:center;gap:6px;font-variant-numeric:tabular-nums}
</style>
