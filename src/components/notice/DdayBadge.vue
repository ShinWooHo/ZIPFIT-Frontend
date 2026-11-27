<template>
  <!-- 3일 이하로 남으면 보라 배경, 오늘 마감이면 진한 배경 (색은 style.css의 .dday) -->
  <span class="dday" :class="{ 'dday--urgent': left <= 0, 'dday--soon': left > 0 && left <= 3 }">
    {{ left < 0 ? '마감' : left === 0 ? '오늘 마감' : 'D-' + left }}
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { daysLeft } from '../../utils/format'

// 접수 마감일 ('YYYY-MM-DD')
const props = defineProps({
  end: { type: String, required: true },
})

const left = computed(() => daysLeft(props.end))
</script>
