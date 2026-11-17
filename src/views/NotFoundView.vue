<template>
  <div class="page">
    <div class="container">
      <div class="card">
        <div class="empty">
          <AppIcon name="search" />
          <b>화면을 찾을 수 없어요</b>
          주소가 바뀌었거나 아직 준비 중인 화면이에요.<br />
          <RouterLink class="btn btn--primary btn--sm" to="/">홈으로 가기</RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import AppIcon from '../components/common/AppIcon.vue'
</script>