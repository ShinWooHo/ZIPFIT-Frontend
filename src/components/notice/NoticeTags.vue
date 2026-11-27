<template>
  <span class="tag tag--type">{{ notice.supplyType }}</span>
  <span v-if="notice.target" class="tag tag--line">{{ notice.target }}</span>
  <span v-if="notice.isCorrection" class="tag tag--brand">정정공고</span>
</template>

<script setup>
// 태그 모양은 style.css의 .tag를 써요
defineProps({
  notice: { type: Object, required: true },
})
</script>
