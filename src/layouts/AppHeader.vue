<template>
  <header class="hd">
    <div class="container hd__in">
      <RouterLink class="logo" to="/" aria-label="집핏 홈">
        <!-- 로고: 보라 네모 안에 지붕 + 체크 -->
        <svg class="logo__mark" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="9" fill="#5B47E0" />
          <path d="M8 15.5 16 8.5l8 7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
          <path d="m11.2 19 3.3 3.3 6.3-6.6" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span class="logo__name">집핏</span>
        <span class="logo__tag">공공임대 신청 자격 확인</span>
      </RouterLink>
    

      <!-- 위쪽 메뉴 (지금 보는 메뉴에 보라 밑줄) -->
      <nav class="nav" aria-label="주 메뉴">
        <RouterLink v-for="item in navItems" :key="item.to" :to="item.to"
                    class="nav__a" :class="{ 'is-active': isActive(item.to) }">
          {{ item.label }}
        </RouterLink>
      </nav>

      <!-- 오른쪽: 로그인 상태에 따라 바뀜 -->
      <div class="hd__right">
        <template v-if="auth.isLoggedIn">
          <RouterLink to="/my" class="btn btn--sm" :class="route.path.startsWith('/my') ? 'btn--primary' : 'btn--soft'">
            <AppIcon name="user" />my
          </RouterLink>
          <button type="button" class="btn btn--ghost btn--sm" :disabled="loggingOut" @click="logout">
            {{ loggingOut ? '로그아웃 중...' : '로그아웃' }}
          </button>
        </template>
        <template v-else>
          <RouterLink to="/login" class="btn btn--ghost btn--sm">로그인</RouterLink>
          <RouterLink to="/signup" class="btn btn--primary btn--sm">회원가입</RouterLink>
        </template>
      </div>

      <!-- 좁은 화면에서만 보이는 ≡ 버튼 -->
      <button type="button" class="hd__menu" aria-label="메뉴 열기" :aria-expanded="drawerOpen"
              @click="drawerOpen = !drawerOpen">
        <AppIcon name="menu" />
      </button>
    </div>

    <!-- ≡ 버튼을 누르면 펼쳐지는 메뉴 (안의 링크·버튼을 누르면 닫혀요. 지금 보는 화면 링크를 눌러도) -->
    <div class="drawer" :class="{ 'is-open': drawerOpen }" @click="drawerOpen = false">
      <RouterLink v-for="item in navItems" :key="item.to" :to="item.to">{{ item.label }}</RouterLink>
      <template v-if="auth.isLoggedIn">
        <RouterLink to="/my">my</RouterLink>
        <button type="button" @click="logout">로그아웃</button>
      </template>
      <template v-else>
        <RouterLink to="/login">로그인</RouterLink>
        <RouterLink to="/signup">회원가입</RouterLink>
      </template>
    </div>
  </header>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useUiStore } from '../stores/ui'
import AppIcon from '../components/common/AppIcon.vue'
import { hasAdminRole } from '../utils/adminRole' // 관리자에게만 SH 등록 메뉴를 보여 줘요 (실제 권한은 백엔드가 검사)

// 위쪽 메뉴 목록 (주소, 이름)
const NAV = [
  { to: '/', label: '홈' },
  { to: '/notices', label: '공고 찾기' },
  { to: '/chatbot', label: '챗봇' },
]
// 관리자만 보는 메뉴 (안에서 대시보드 · 공고 검수 · SH 등록 · 수정 이력으로 가요)
const ADMIN_NAV = { to: '/admin', label: '관리자' }

const auth = useAuthStore()
const ui = useUiStore()       // 알림창(토스트)
const route = useRoute()      // 지금 주소 (읽기용)
const router = useRouter()    // 주소 이동용
const drawerOpen = ref(false) // 좁은 화면 메뉴가 열렸는지
const loggingOut = ref(false)

// 보여 줄 메뉴: 관리자로 로그인했으면 'SH 공고 등록'을 뒤에 붙여요
const navItems = computed(() => (hasAdminRole(auth.accessToken) ? [...NAV, ADMIN_NAV] : NAV))

// 지금 보는 메뉴인지: 홈은 주소가 딱 '/'일 때만, 나머지는 그 주소로 시작하면 (/notices/3도 '공고 찾기')
function isActive(to) {
  return to === '/' ? route.path === '/' : route.path.startsWith(to)
}

// 다른 화면으로 가면 열려 있던 메뉴를 닫아요
watch(() => route.fullPath, () => { drawerOpen.value = false })

// 로그아웃: 서버에 알려서 리프레시 토큰을 지우고 홈으로 + 알림창
async function logout() {
  loggingOut.value = true
  try {
    await auth.logout()
    router.push('/')
    ui.toast('로그아웃했어요')
  } finally {
    loggingOut.value = false
  }
}
</script>


<style scoped>
.hd{position:sticky;top:0;z-index:50;background:rgba(255,255,255,.9);-webkit-backdrop-filter:saturate(180%) blur(12px);backdrop-filter:saturate(180%) blur(12px);border-bottom:1px solid var(--line)}
.hd__in{height:var(--hd-h);display:flex;align-items:center;gap:28px}
.logo{display:flex;align-items:center;gap:10px;flex-shrink:0}
.logo__mark{width:30px;height:30px}
.logo__name{font-size:19px;font-weight:800;letter-spacing:-.02em;color:var(--ink)}
.logo__tag{padding-left:12px;border-left:1px solid var(--line);font-size:12.5px;color:var(--mute)}
.nav{display:flex;gap:2px;height:100%}
.nav__a{position:relative;display:flex;align-items:center;padding:0 14px;font-size:15px;font-weight:600;color:var(--sub);transition:color .15s}
.nav__a:hover{color:var(--ink)}
.nav__a.is-active{color:var(--brand)}
.nav__a.is-active::after{content:"";position:absolute;left:14px;right:14px;bottom:-1px;height:2px;border-radius:2px 2px 0 0;background:var(--brand)}
.hd__right{margin-left:auto;display:flex;align-items:center;gap:8px}
.hd__menu{display:none;width:40px;height:40px;border:0;border-radius:10px;background:none;font-size:22px;color:var(--ink);place-items:center}
.hd__menu:hover{background:var(--n-100)}
.drawer{display:none;border-top:1px solid var(--line);background:#fff;padding:8px 16px 16px}
.drawer.is-open{display:block}
.drawer a,.drawer button{display:flex;align-items:center;width:100%;height:48px;padding:0 8px;border:0;border-bottom:1px solid var(--line-2);background:none;font-size:15px;font-weight:600;color:var(--ink);text-align:left}

/* 화면 너비에 따라 */
@media (max-width:1100px){ .logo__tag{display:none} }
@media (max-width:900px){
  .nav,.hd__right{display:none}
  .hd__menu{display:grid;margin-left:auto}
}

/* 넓은 화면으로 돌아오면 열려 있던 메뉴는 숨겨요 */
@media (min-width:901px){ .drawer.is-open{display:none} }
</style>