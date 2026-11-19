<template>
  <section :id="id" class="card me__sec">
    <div class="card__head">
      <div>
        <h2 class="card__title">{{ title }}</h2>
        <p class="card__desc">{{ desc }}</p>
      </div>
      <!-- 제목 오른쪽 자리 (예: 수정하기 버튼, 알림 스위치) -->
      <slot name="head" />
    </div>
    <div class="card__body" :style="flush ? 'padding:0' : null">
      <slot />
    </div>
  </section>
</template>

<script setup>
// my 화면의 구역 하나 (카드). 제목·설명은 props로, 내용은 slot으로 받아요
defineProps({
  id: { type: String, required: true }, // 왼쪽 메뉴가 이 id로 찾아가요
  title: String,
  desc: String,
  flush: Boolean,                        // true면 안쪽 여백 없이 (입력 폼처럼 꽉 채울 때)
})
</script>