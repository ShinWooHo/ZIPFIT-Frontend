<template>
    <header class="header">
        <div class="inner">
            <RouterLink to="/" class="logo">집핏</RouterLink>
            <nav class="menu">
                <RouterLink to="/notices">공고</RouterLink>
                <RouterLink to="/profile">내 정보</RouterLink>
                <RouterLink to="/notifications">알림 설정</RouterLink>
            </nav>

            <!-- 로그인 상태에 따라 오른쪽 버튼이 바뀜 -->
            <div v-if="auth.isLoggedIn" class="right">
                <button type="button" class="btn" :disabled="loggingOut" @click="logout">
                    {{ loggingOut ? '로그아웃 중...' : '로그아웃' }}
                </button>
            </div>
            <div v-else class="right">
                <RouterLink to="/login" class="btn">로그인</RouterLink>
                <RouterLink to="/signup" class="btn btn-primary">회원가입</RouterLink>
            </div>
        </div>
    </header>    
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const router = useRouter()
const loggingOut = ref(false)

// 지금은 화면의 토큰만 지움
// 서버 로그아웃 (POST /auth/logout, 리프레시 토큰 삭제)은 feature/logout에서 연결 예정
async function logout() {
    loggingOut.value = true
    try {
        await auth.logout()
        router.push('/login')
    } finally {
        loggingOut.value = false
    }
}


</script>


<style scoped>
.header {
    background: #fff;
    border-bottom: 1px solid var(--line);
}

.inner {
    max-width: 1000px;
    margin: 0 auto;
    height: 58px;
    padding: 0 20px;
    display: flex;
    align-items: center;
    gap: 32px;
}

.logo {
    font-size: 21px;
    font-weight: 800;
    color: var(--blue);
}

.menu {
    display: flex;
    gap: 20px;
    height: 100%;
}

.menu a {
    display: flex;
    align-items: center;
    color: var(--sub);
    border-bottom: 2px solid transparent;
}

/* 지금 보고 있는 메뉴 강조 (RouterLink가 자동으로 붙여주는 클래스) */
.menu a.router-link-active {
    color: var(--ink);
    font-weight: 700;
    border-bottom-color: var(--blue);
}

.right {
    margin-left: auto; /* 오른쪽 끝으로 밀기 */
    display: flex;
    gap: 8px;
}
</style>