<template>
  <div class="page">
    <div class="container">
      <RouterLink class="back" to="/notices"><AppIcon name="arrow-left" />공고 목록</RouterLink>
      <!-- 공고 상세: 3단계에서 채워요 -->
      <div class="card">
        <div class="empty">
          <AppIcon name="file" />
          <b>공고 상세는 3단계에서 만들어요</b>공고 번호 {{ route.params.id }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRoute } from 'vue-router'
import AppIcon from '../../components/common/AppIcon.vue'

const route = useRoute()
</script>