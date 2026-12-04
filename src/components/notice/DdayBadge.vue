<template>
  <!-- 오늘 마감은 진한 빨강, D-1은 연한 빨강, D-2 · D-3은 보라, 이미 마감은 진한 남색 (색은 style.css의 .dday) -->
  <span class="dday" :class="{
    'dday--urgent': left < 0,
    'dday--today': left === 0,
    'dday--tomorrow': left === 1,
    'dday--soon': left >= 2 && left <= 3,
  }">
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
