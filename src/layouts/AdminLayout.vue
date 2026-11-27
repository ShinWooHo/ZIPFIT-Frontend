<template>
  <div class="page">
    <div class="container">
      <!-- 관리자가 아니면 안내만 보여 줘요 (실제 권한은 백엔드가 검사해요) -->
      <section v-if="!isAdmin" class="card">
        <div class="empty">
          <AppIcon name="lock" />
          <b>관리자만 볼 수 있어요</b>
          관리자 계정으로 로그인하면 들어올 수 있어요.
          <br><RouterLink class="btn btn--secondary btn--sm" to="/">홈으로</RouterLink>
        </div>
      </section>

      <!-- 왼쪽 메뉴 + 오른쪽에 고른 화면 -->
      <div v-else class="adm">
        <nav class="adm__nav" aria-label="관리자 메뉴">
          <h2>관리자</h2>
          <RouterLink v-for="item in NAV" :key="item.to" :to="item.to"
                      :class="{ 'is-active': isActive(item.to) }" :aria-current="isActive(item.to) ? 'page' : undefined">
            <AppIcon :name="item.icon" />{{ item.label }}
            <!-- 공고 검수 옆에 확인 필요 공고 수 -->
            <small v-if="item.to === '/admin/reviews' && reviewCount">{{ reviewCount }}</small>
          </RouterLink>
        </nav>
        <div class="adm__main">
          <RouterView />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { hasAdminRole } from '../utils/adminRole'
import { getReviews } from '../api/admin'
import AppIcon from '../components/common/AppIcon.vue'

// 관리자 메뉴 (주소, 아이콘, 이름)
const NAV = [
  { to: '/admin', icon: 'grid', label: '대시보드' },
  { to: '/admin/reviews', icon: 'list-check', label: '공고 검수' },
  { to: '/admin/sh-notices', icon: 'upload', label: 'SH 공고 등록' },
  { to: '/admin/logs', icon: 'history', label: '수정 이력' },
]

const auth = useAuthStore()
const route = useRoute()
const isAdmin = computed(() => hasAdminRole(auth.accessToken))
const reviewCount = ref(0)

// 대시보드는 주소가 딱 /admin일 때만, 나머지는 그 주소로 시작하면 지금 메뉴
function isActive(to) {
  return to === '/admin' ? route.path.replace(/\/$/, '') === '/admin' : route.path.startsWith(to)
}

// 확인 필요 공고 수 (승인은 검수 상세에서 하고, 상세는 이 틀 밖이라 돌아오면 다시 세요)
onMounted(async () => {
  if (!isAdmin.value) return
  try {
    reviewCount.value = (await getReviews('REVIEW_REQUIRED')).data.length
  } catch {
    reviewCount.value = 0 // 숫자만 못 보여 주고 메뉴는 그대로 써요
  }
})
</script>